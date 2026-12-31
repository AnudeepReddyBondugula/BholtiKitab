#!/usr/bin/env python3
"""Check a script.json against script.schema.json and a few extra rules.

Usage: python3 check_script.py path/to/script.json [--format-only]

--format-only skips the word count and the page check. Use it for example.json,
which is short and has no source.md. Exit code: 0 = passed, 1 = problems found.
"""
import json
import re
import sys
from pathlib import Path

MIN_WORDS, MAX_WORDS = 700, 1400
WORDS_PER_MINUTE = 140


def schema_errors(script):
    try:
        from jsonschema import Draft202012Validator
    except ImportError:
        sys.exit("The jsonschema library is missing. Run: pip install --user jsonschema")
    schema = json.loads(Path(__file__).with_name("script.schema.json").read_text("utf-8"))
    errors = []
    for e in sorted(Draft202012Validator(schema).iter_errors(script), key=lambda e: list(map(str, e.absolute_path))):
        where = "".join(f"[{p}]" if isinstance(p, int) else f".{p}" for p in e.absolute_path).lstrip(".")
        path = list(e.absolute_path)
        if path[:1] == ["scenes"] and len(path) > 1:
            scene = script["scenes"][path[1]]
            if isinstance(scene, dict) and scene.get("id"):
                where += f" (scene {scene['id']})"
        # A failed pattern is hard to read, so show the rule's description instead.
        message = f"must be: {e.schema['description']}" if e.validator == "pattern" else e.message
        errors.append(f"{where or 'script'}: {message}")
    return errors


def rule_errors(script):
    """Rules that a JSON schema cannot express."""
    errors, scenes = [], script["scenes"]
    for number, scene in enumerate(scenes, 1):
        sid, kind, screen = scene["id"], scene["type"], scene["screen"]
        if sid != f"s{number:02}":
            errors.append(f"scene {number}: id is {sid}, expected s{number:02}")
        if (kind == "title") != (number == 1):
            errors.append(f"{sid}: the first scene, and only that one, must be type title")
        if (kind == "recap") != (number == len(scenes)):
            errors.append(f"{sid}: the last scene, and only that one, must be type recap")
        if kind == "diagram":
            ids = [box["id"] for box in screen["boxes"]]
            for repeated in sorted({i for i in ids if ids.count(i) > 1}):
                errors.append(f"{sid}: box id '{repeated}' is used more than once")
            for arrow in screen["arrows"]:
                for end in ("from", "to"):
                    if arrow[end] not in ids:
                        errors.append(f"{sid}: arrow {end} '{arrow[end]}' is not a box")
        if kind == "code-walkthrough":
            count = len(screen["code"].split("\n"))
            for line in sorted({n for h in screen["highlights"] for n in h["lines"] if n > count}):
                errors.append(f"{sid}: highlighted line {line} does not exist, the code has {count} lines")
    return errors


def page_errors(script, script_path):
    source = script_path.with_name("source.md")
    if not source.exists():
        return [f"cannot check pages: {source} not found"]
    match = re.search(r"^- PDF pages:\s*(\d+)(?:\s*[-–]\s*(\d+))?", source.read_text("utf-8"), re.M)
    if not match:
        return [f"cannot check pages: no 'PDF pages' line in {source}"]
    first, last = int(match[1]), int(match[2] or match[1])
    return [
        f"{scene['id']}: page {page} is outside the topic's pages {first}-{last}"
        for scene in script["scenes"] for page in scene["sourcePages"] if not first <= page <= last
    ]


def main():
    args = [a for a in sys.argv[1:] if a != "--format-only"]
    format_only = "--format-only" in sys.argv
    if len(args) != 1:
        sys.exit(__doc__)
    path = Path(args[0])
    try:
        script = json.loads(path.read_text("utf-8"))
    except (OSError, ValueError) as error:
        sys.exit(f"FAILED: cannot read {path}: {error}")

    errors = schema_errors(script)
    if not errors:  # the other rules need the right shape first
        words = sum(len(scene["narration"].split()) for scene in script["scenes"])
        errors = rule_errors(script)
        if not format_only:
            errors += page_errors(script, path)
            if not MIN_WORDS <= words <= MAX_WORDS:
                errors.append(f"narration is {words} words, expected {MIN_WORDS} to {MAX_WORDS}")

    if errors:
        print(f"FAILED: {len(errors)} problem(s) in {path}")
        for error in errors:
            print(f"  - {error}")
        sys.exit(1)
    print(f"PASSED: {path}")
    print(f"  {len(script['scenes'])} scenes, {words} words, about {words / WORDS_PER_MINUTE:.1f} minutes")


if __name__ == "__main__":
    main()
