#!/usr/bin/env node
// Turns a topic's script.json into pictures or a video. No AI is needed to run it.
//
//   node render.mjs <topic folder> --stills   one picture per scene, in <topic folder>/stills/
//   node render.mjs <topic folder> --time     renders one scene and estimates the full time
//   node render.mjs <topic folder>            the full video, as <topic folder>/video.mp4
//
// If the voice tool made <topic folder>/audio/, the video gets sound and follows its timing.
// Every run checks script.json first. Any problem stops it with a message and exit code 1.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync } from "node:fs";
import { cpus, tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";

const root = import.meta.dirname;
const seconds = (ms) => (ms < 90_000 ? `${Math.round(ms / 1000)} seconds` : `${(ms / 60_000).toFixed(1)} minutes`);
const stop = (message) => {
  console.error(`\nSTOPPED: ${message}`);
  process.exit(1);
};

// ---- What to do ----
const flags = process.argv.slice(2).filter((a) => a.startsWith("--"));
const [folder, ...extra] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const unknown = flags.find((f) => !["--stills", "--time"].includes(f));
if (!folder || extra.length || unknown || flags.length > 1) stop("Usage: node render.mjs <topic folder> [--stills | --time]");
const topic = resolve(folder);
const scriptPath = join(topic, "script.json");
if (!existsSync(scriptPath)) stop(`No script.json in ${topic}`);

// ---- Check the script ----
const check = spawnSync("python3", [join(root, ".claude/skills/write-script/check_script.py"), scriptPath], { stdio: "inherit" });
if (check.error) stop(`Could not run the script checker: ${check.error.message}`);
if (check.status !== 0) stop("script.json did not pass the check above. Fix it and run this again.");
const script = JSON.parse(readFileSync(scriptPath, "utf8"));

// ---- Audio ----
// The voice tool writes audio/timings.json. Without it the video is silent, and the length of
// each scene is an estimate. The audio is added to the script in memory only.
const audioFolder = join(topic, "audio");
const hasAudio = existsSync(join(audioFolder, "timings.json"));
if (hasAudio) {
  const timings = JSON.parse(readFileSync(join(audioFolder, "timings.json"), "utf8"));
  const old = script.scenes.filter((s) => timings[s.id]?.narration !== s.narration || !existsSync(join(audioFolder, `${s.id}.wav`)));
  if (old.length) stop(`The audio does not match script.json in ${old.map((s) => s.id).join(", ")}. Make the narration again with the voice tool.`);
  for (const scene of script.scenes) {
    const { seconds, sentences } = timings[scene.id];
    scene.audio = { file: `${scene.id}.wav`, seconds, sentences };
  }
}
console.log(hasAudio ? "Audio: found for every scene" : "Audio: none, so the video will be silent");

// ---- Tools ----
// Uses the installed Chrome, so nothing is downloaded. The "headless shell" version is two to
// three times faster than full Chrome. On another computer, set VIDEO_CHROME_PATH to one.
const browserExecutable = process.env.VIDEO_CHROME_PATH ?? "/opt/pw-browsers/chromium_headless_shell";
if (!existsSync(browserExecutable)) stop(`Chrome was not found at ${browserExecutable}. Set VIDEO_CHROME_PATH to your Chrome program.`);
let bundler, renderer;
try {
  bundler = await import("@remotion/bundler");
  renderer = await import("@remotion/renderer");
} catch (error) {
  stop(`Remotion is not ready. Run "npm ci" in ${root} first. (${error.message.split("\n")[0]})`);
}

const work = mkdtempSync(join(tmpdir(), "bholtikitab-"));
process.on("exit", () => rmSync(work, { recursive: true, force: true }));
const shared = { browserExecutable, logLevel: "error" };
// One browser for all the small steps. The full render opens its own.
let puppeteerInstance;
const video = { ...shared, codec: "h264", colorSpace: "bt709", muted: !hasAudio, concurrency: cpus().length };

try {
  console.log("Preparing the templates...");
  const serveUrl = await bundler.bundle({ entryPoint: join(root, "templates/index.tsx"), outDir: join(work, "bundle"), enableCaching: false, publicDir: hasAudio ? audioFolder : null });
  puppeteerInstance = await renderer.openBrowser("chrome", shared);
  const select = (id, inputProps) => renderer.selectComposition({ ...shared, puppeteerInstance, serveUrl, id, inputProps });

  // Draws the last frame of every scene, when everything is visible. The templates look for
  // overlaps on that frame, so this finds layout problems in seconds instead of mid-render.
  const drawScenes = async (out) => {
    const problems = [];
    for (const [index, scene] of script.scenes.entries()) {
      const inputProps = { script, index };
      try {
        const composition = await select("Scene", inputProps);
        const file = out && join(out, `${scene.id}-${scene.type}.png`);
        await renderer.renderStill({ ...shared, puppeteerInstance, serveUrl, composition, inputProps, frame: composition.durationInFrames - 1, output: file });
        if (file) console.log(`  ${relative(process.cwd(), file)}`);
      } catch (error) {
        problems.push(`${scene.id}: ${error.message.split("\n")[0]}`);
      }
    }
    if (problems.length) throw new Error(`${problems.length} scene(s) could not be drawn:\n  ${problems.join("\n  ")}`);
  };

  if (flags[0] === "--stills") {
    const out = join(topic, "stills");
    rmSync(out, { recursive: true, force: true });
    mkdirSync(out);
    await drawScenes(out);
    console.log(`DONE: ${script.scenes.length} stills`);
  } else if (flags[0] === "--time") {
    // A diagram has the most to draw, so it gives a careful estimate.
    const index = Math.max(0, script.scenes.findIndex((s) => s.type === "diagram"));
    const inputProps = { script, index };
    const scene = await select("Scene", inputProps);
    const full = await select("Video", { script });
    const start = Date.now();
    await renderer.renderMedia({ ...video, serveUrl, composition: scene, inputProps, outputLocation: join(work, "scene.mp4") });
    const took = Date.now() - start;
    console.log(`Scene ${script.scenes[index].id}: ${scene.durationInFrames} frames in ${seconds(took)}`);
    console.log(`DONE: the full video has ${full.durationInFrames} frames (${seconds((full.durationInFrames / full.fps) * 1000)} long). Estimated render time: ${seconds((took / scene.durationInFrames) * full.durationInFrames)}`);
  } else {
    console.log("Checking the layout of every scene...");
    await drawScenes(null);
    const inputProps = { script };
    const composition = await select("Video", inputProps);
    console.log(`Rendering ${composition.durationInFrames} frames (${seconds((composition.durationInFrames / composition.fps) * 1000)} of video)...`);
    // Rendered elsewhere first, so a failed run never leaves a broken video.mp4 or replaces a good one.
    const partial = join(topic, "video.partial.mp4");
    const start = Date.now();
    let shown = 0;
    try {
      await renderer.renderMedia({
        ...video, serveUrl, composition, inputProps, outputLocation: partial,
        onProgress: ({ progress }) => {
          if (progress * 100 >= shown + 10 && shown < 90) {
            shown = Math.floor(progress * 10) * 10;
            console.log(`  ${shown}% after ${seconds(Date.now() - start)}`);
          }
        },
      });
      renameSync(partial, join(topic, "video.mp4"));
    } finally {
      rmSync(partial, { force: true });
    }
    const size = statSync(join(topic, "video.mp4")).size / 1024 / 1024;
    console.log(`DONE: ${relative(process.cwd(), join(topic, "video.mp4"))} (${size.toFixed(1)} MB) in ${seconds(Date.now() - start)}`);
  }
} catch (error) {
  stop(error.message.split("\n    at ")[0]);
}
process.exit(0);
