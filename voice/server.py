# /// script
# requires-python = ">=3.10"
# dependencies = ["mcp==2.4.1", "kokoro-onnx==0.7.0", "soundfile==0.14.0"]
# ///
"""MCP server that turns approved narration into speech with Kokoro, a free open model.

Claude Code starts it from .mcp.json and talks to it over standard input and output, so
nothing here may print to standard output. No key and no account are needed. The voice
model (about 350 MB) is downloaded once per machine, the first time a tool is used.
"""
import asyncio
import hashlib
import json
import re
import sys
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf
from mcp.server import MCPServer
from mcp.server.mcpserver.exceptions import ToolError

ROOT = Path(__file__).resolve().parent.parent
PLAYGROUND = ROOT / "playground"
CACHE = Path.home() / ".cache" / "bholtikitab"
# A fixed version and checksum, so the voice cannot change without us noticing.
MODEL_URL = "https://huggingface.co/fastrtc/kokoro-onnx/resolve/8d07950c9b6c87ce6809e9bba7bd494336217c2a/"
MODEL_FILES = {
    "kokoro-v1.0.onnx": "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5",
    "voices-v1.0.bin": "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
}
VOICE, LANGUAGE, SPEED = "af_heart", "en-us", 1.0
# Seconds of silence: before the first word, between sentences, and after the last word.
BEFORE, BETWEEN, AFTER = 0.4, 0.35, 0.8

server = MCPServer("voice")
_model = None


def load_model():
    global _model
    if _model is None:
        CACHE.mkdir(parents=True, exist_ok=True)
        for name, checksum in MODEL_FILES.items():
            path = CACHE / name
            if not path.exists():
                print(f"Downloading {name}...", file=sys.stderr)
                partial = path.with_suffix(".partial")
                urllib.request.urlretrieve(MODEL_URL + name, partial)
                with partial.open("rb") as f:
                    found = hashlib.file_digest(f, "sha256").hexdigest() if hasattr(hashlib, "file_digest") else hashlib.sha256(f.read()).hexdigest()
                if found != checksum:
                    partial.unlink()
                    raise ToolError(f"{name} does not match its checksum, so it was not used.")
                partial.rename(path)
        from kokoro_onnx import Kokoro

        _model = Kokoro(str(CACHE / "kokoro-v1.0.onnx"), str(CACHE / "voices-v1.0.bin"))
    return _model


def pronunciations() -> dict[str, str]:
    return json.loads((ROOT / "voice" / "pronunciations.json").read_text("utf-8"))


def spoken(text: str, words: dict[str, str]) -> str:
    """Replaces hard words with a spelling that the voice reads correctly."""
    for word, say in words.items():
        text = re.sub(rf"\b{re.escape(word)}\b", lambda _: say, text)
    return text


def speak(text: str, words: dict[str, str]) -> tuple[np.ndarray, int, list[dict]]:
    """Speaks one sentence at a time, so the start of each sentence is known exactly."""
    model, pieces, sentences, rate, position = load_model(), [], [], 24000, 0

    def add(samples):
        nonlocal position
        pieces.append(samples.astype(np.float32))
        position += len(samples)

    add(np.zeros(int(BEFORE * rate)))
    parts = [s for s in re.split(r"(?<=[.!?])\s+", text.strip()) if s]
    for i, sentence in enumerate(parts):
        audio, rate = model.create(spoken(sentence, words), voice=VOICE, speed=SPEED, lang=LANGUAGE)
        sentences.append({"start": round(position / rate, 3), "text": sentence})
        add(audio)
        add(np.zeros(int((BETWEEN if i < len(parts) - 1 else AFTER) * rate)))
    return np.concatenate(pieces), rate, sentences


def narrate(folder: str, scenes: list[str] | None) -> str:
    topic = (ROOT / folder).resolve()
    if PLAYGROUND not in topic.parents:
        raise ToolError("The topic folder must be inside playground/.")
    if not (topic / "script.json").exists():
        raise ToolError(f"No script.json in {folder}")
    script = json.loads((topic / "script.json").read_text("utf-8"))
    ids = [s["id"] for s in script["scenes"]]
    if unknown := set(scenes or []) - set(ids):
        raise ToolError(f"No such scene: {', '.join(sorted(unknown))}")

    out = topic / "audio"
    out.mkdir(exist_ok=True)
    index = out / "timings.json"
    old = json.loads(index.read_text("utf-8")) if index.exists() else {}
    words, new, report = pronunciations(), {}, []
    for scene in script["scenes"]:
        sid, text = scene["id"], scene["narration"]
        settings = [VOICE, LANGUAGE, SPEED, BEFORE, BETWEEN, AFTER, spoken(text, words)]
        made_from = hashlib.sha256(json.dumps(settings).encode()).hexdigest()
        wav = out / f"{sid}.wav"
        same = old.get(sid, {}).get("madeFrom") == made_from and wav.exists()
        if scenes and sid not in scenes:
            if sid in old:
                new[sid] = old[sid]
            continue
        if same and not scenes:
            new[sid] = old[sid]
            report.append(f"{sid}: {new[sid]['seconds']:.1f} s (unchanged)")
            continue
        audio, rate, sentences = speak(text, words)
        sf.write(wav, audio, rate, subtype="PCM_16")
        # "narration" lets render.mjs notice when the script changed after the audio was made.
        new[sid] = {"seconds": round(len(audio) / rate, 3), "narration": text, "sentences": sentences, "madeFrom": made_from}
        report.append(f"{sid}: {new[sid]['seconds']:.1f} s")
    index.write_text(json.dumps(new, indent=2, ensure_ascii=False), "utf-8")
    total = sum(s["seconds"] for s in new.values())
    missing = [i for i in ids if i not in new]
    report.append(f"Total: {total / 60:.1f} minutes for {len(new)} of {len(ids)} scenes, in {out.relative_to(ROOT)}/")
    if missing:
        report.append(f"Still without audio: {', '.join(missing)}")
    return "\n".join(report)


# One job at a time: two would compete for the same processor and files.
_busy = asyncio.Lock()


@server.tool()
async def narrate_topic(topic_folder: str, scenes: list[str] | None = None) -> str:
    """Make the narration audio for one topic from its approved script.json.

    Writes one WAV per scene and audio/timings.json into the topic folder, and returns the
    length of each scene. Scenes whose words did not change are kept. This can take a few
    minutes. Use it only after the user approved the topic's notes and script.

    topic_folder: path from the repo root, such as playground/coffee-guide/01-taking-orders
    scenes: scene ids to make again, such as ["s02"]. Leave it out for the whole topic.
    """
    async with _busy:
        return await asyncio.to_thread(narrate, topic_folder, scenes)


@server.tool()
async def preview_voice(text: str) -> str:
    """Speak a short text (up to 500 characters) and save it as playground/voice-preview.wav.

    Use it to hear how a word sounds before adding it to voice/pronunciations.json.
    """
    if not 0 < len(text.strip()) <= 500:
        raise ToolError("Give 1 to 500 characters.")
    async with _busy:
        audio, rate, _ = await asyncio.to_thread(speak, text, pronunciations())
    PLAYGROUND.mkdir(exist_ok=True)
    sf.write(PLAYGROUND / "voice-preview.wav", audio, rate, subtype="PCM_16")
    return f"playground/voice-preview.wav, {len(audio) / rate:.1f} seconds"


if __name__ == "__main__":
    server.run()
