import { spokenAt } from "./cues";
import { theme } from "./theme";
import type { Scene } from "./types";

const WORDS_PER_MINUTE = 140;
const SHORTEST_SECONDS = 4;

// How long a scene lasts: as long as its audio. Without audio, for a silent preview, it is
// an estimate from the number of words.
export const sceneFrames = (scene: Scene): number => {
  const words = scene.narration.trim().split(/\s+/).length;
  const seconds = scene.audio?.seconds ?? Math.max(SHORTEST_SECONDS, (words / WORDS_PER_MINUTE) * 60);
  return Math.ceil(seconds * theme.fps);
};

type Options = { from: number; to: number; kind?: "list" | "links" };
export type Reveal = (items: string[], options: Options) => number[];

// The frame at which each item appears. Without audio the items are spread evenly between
// `from` and `to` (0 = start of the scene, 1 = end). With audio each one appears just before
// its words are spoken, and an item that is never named keeps a place between its neighbours.
export const revealFrames = (scene: Scene, items: string[], { from, to, kind = "list" }: Options): number[] => {
  const length = sceneFrames(scene);
  const even = items.map((_, i) => length * (items.length <= 1 ? from : from + ((to - from) * i) / (items.length - 1)));
  if (!scene.audio || items.length === 0) return even.map(Math.round);

  const lead = 0.3 * theme.fps;
  const known = spokenAt(items, scene.audio, kind).map((s) => (s === null ? null : s * theme.fps - lead));
  const times = known.map((time, i) => {
    if (time !== null) return time;
    let a = i, b = i;
    while (a >= 0 && known[a] === null) a--;
    while (b < known.length && known[b] === null) b++;
    const start = a < 0 ? length * from : known[a]!;
    const end = b >= known.length ? length * to : known[b]!;
    return end > start ? start + ((end - start) * (i - a)) / (b - a) : even[i];
  });
  // The first point never leaves the screen empty for long, and nothing comes too late to read.
  const earliest = Math.min(...times);
  const latest = length - 2 * theme.fps;
  const limited = times.map((t) => Math.max(8, Math.min(kind === "list" && t === earliest ? Math.min(t, length * 0.4) : t, latest)));
  if (kind === "list") for (let i = 1; i < limited.length; i++) limited[i] = Math.max(limited[i], limited[i - 1] + 14);
  return limited.map(Math.round);
};
