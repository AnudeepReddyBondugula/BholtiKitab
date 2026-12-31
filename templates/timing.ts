import { theme } from "./theme";
import type { Scene } from "./types";

const WORDS_PER_MINUTE = 140;
const SHORTEST_SECONDS = 4;

// How long a scene lasts. There is no audio yet, so this is an estimate from the
// narration. Chapter 5 replaces only this function with the real audio length.
export const sceneFrames = (scene: Scene): number => {
  const words = scene.narration.trim().split(/\s+/).length;
  const seconds = Math.max(SHORTEST_SECONDS, (words / WORDS_PER_MINUTE) * 60);
  return Math.ceil(seconds * theme.fps);
};

// When item `i` of `count` appears, spread evenly between two parts of the scene
// (0 = start, 1 = end).
export const revealAt = (i: number, count: number, sceneLength: number, from = 0.08, to = 0.78) =>
  Math.round(sceneLength * (count <= 1 ? from : from + ((to - from) * i) / (count - 1)));
