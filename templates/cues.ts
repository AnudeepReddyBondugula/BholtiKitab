import type { SceneAudio } from "./types";

// Finds when an on-screen item is spoken, by looking for its words in the narration. The
// start of each sentence is exact. The place inside a sentence is estimated from its length.
const NUMBERS: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10" };
const SMALL = new Set("a an and are as at be by can do for from go goes have in into is it its not of on one's or so that the then they this to up with you your".split(" "));
const stem = (word: string) => word.replace(/(ing|ed|es|s)$/, (end) => (word.length - end.length >= 3 ? "" : end));

type Word = { word: string; at: number }; // `at`: 0 = start of the text, 1 = end
const words = (text: string): Word[] => {
  const found = [...text.toLowerCase().matchAll(/([^a-z0-9]*)([a-z0-9]+)/g)].map((m) => ({
    word: NUMBERS[m[2]] ?? stem(m[2]),
    at: (m.index + m[0].length) / text.length,
    close: /^\s*$/.test(m[1]), // no comma, colon or full stop before it
  }));
  const joined: Word[] = [];
  for (const { word, at, close } of found) {
    const last = joined[joined.length - 1];
    const before = joined[joined.length - 2];
    // "Tables one and two" names two tables.
    const name = last?.word === "and" ? before?.word.match(/^([a-z]{3,})\d+$/)?.[1] : undefined;
    if (/^\d+$/.test(word) && name) {
      joined.push({ word: name + word, at });
      continue;
    }
    // "Table 3" and "table three" are names, so they become one word: table3.
    if (close && /^(\d+|[a-d])$/.test(word) && last && /^[a-z]{3,}$/.test(last.word) && !SMALL.has(last.word)) joined[joined.length - 1] = { word: last.word + word, at };
    else joined.push({ word, at });
  }
  return joined.filter((w) => !SMALL.has(w.word));
};

type Match = { score: number; first: number; last: number };
const matches = (item: string, audio: SceneAudio, common: Map<string, number>): Match[] => {
  const wanted = new Set(words(item).map((w) => w.word));
  return audio.sentences.map(({ start, text }, i) => {
    const end = audio.sentences[i + 1]?.start ?? audio.seconds;
    const hits = words(text).filter((w) => wanted.has(w.word));
    const unique = [...new Set(hits.map((h) => h.word))];
    // A word that most items share, such as "table", says little about which item is meant.
    const score = unique.reduce((sum, w) => sum + 1 / (common.get(w) ?? 1), 0);
    const places = unique.map((w) => hits.find((h) => h.word === w)!.at);
    const time = (place: number) => start + (end - start) * place * 0.9;
    return { score, first: time(Math.min(1, ...places)), last: time(Math.max(0, ...places)) };
  });
};

// The time in seconds for each item, or null when its words are never spoken. A list is
// read from the top, so its points keep their order, and each appears at its first spoken
// word. A link appears when both of its ends were named, and it may be out of order.
export const spokenAt = (items: string[], audio: SceneAudio, kind: "list" | "links"): (number | null)[] => {
  const common = new Map<string, number>();
  for (const item of items) for (const w of new Set(words(item).map((x) => x.word))) common.set(w, (common.get(w) ?? 0) + 1);
  const table = items.map((item) => matches(item, audio, common));
  const enough = 0.3;
  const time = (m: Match) => (m.score < enough ? null : kind === "list" ? m.first : m.last);

  // Choose one sentence per item so that they never go backwards and match best overall.
  const count = audio.sentences.length;
  const total = items.map(() => new Array<number>(count).fill(0));
  const from = items.map(() => new Array<number>(count).fill(0));
  items.forEach((_, i) => {
    let best = 0;
    for (let j = 0; j < count; j++) {
      if (i > 0 && total[i - 1][j] > total[i - 1][best]) best = j;
      from[i][j] = best;
      // A tiny penalty for two items in one sentence, so that equal choices spread out.
      total[i][j] = table[i][j].score + (i > 0 ? total[i - 1][best] - (best === j ? 0.05 : 0) : 0);
    }
  });
  const chosen: number[] = [];
  let j = total[items.length - 1].reduce((a, v, k, all) => (v > all[a] ? k : a), 0);
  for (let i = items.length - 1; i >= 0; i--) {
    chosen[i] = j;
    j = from[i][j];
  }
  // Links may follow a path, or be named in any order. Keep the order unless it fits badly.
  const free = table.map((row) => row.reduce((a, b) => (b.score > a.score + 1e-9 ? b : a)));
  const sum = (list: Match[]) => list.reduce((s, m) => s + m.score, 0);
  const ordered = table.map((row, i) => row[chosen[i]]);
  return (kind === "links" && sum(ordered) < 0.9 * sum(free) ? free : ordered).map(time);
};
