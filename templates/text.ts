import { theme } from "./theme";

// Text is measured before it is drawn, so it can be made to fit instead of
// spilling out of its box. Fonts must be loaded first (see Fonts.tsx).
let context: CanvasRenderingContext2D | null = null;
export const textWidth = (text: string, size: number, weight: number, font: string = theme.fonts.main) => {
  context ??= document.createElement("canvas").getContext("2d")!;
  context.font = `${weight} ${size}px ${font}`;
  return context.measureText(text).width;
};

const wrap = (text: string, width: number, measure: (s: string) => number) => {
  const lines: string[] = [];
  for (const word of text.trim().split(/\s+/)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && measure(`${last} ${word}`) <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
};

export type Fitted = { size: number; lines: string[]; width: number; height: number };
type FitOptions = { width: number; height: number; max: number; weight: number; lineHeight?: number; maxLines?: number };

// The largest size, up to `max`, at which the text fits. Lines are kept about equal.
export const fitText = (text: string, o: FitOptions): Fitted => {
  const lineHeight = o.lineHeight ?? theme.lineHeight.text;
  for (let size = o.max; size >= 8; size -= size > 40 ? 2 : 1) {
    const measure = (s: string) => textWidth(s, size, o.weight);
    let lines = wrap(text, o.width, measure);
    const height = lines.length * size * lineHeight;
    if (height > o.height || lines.length > (o.maxLines ?? 9) || lines.some((l) => measure(l) > o.width)) continue;
    for (let narrow = o.width * 0.95; narrow > o.width * 0.3; narrow *= 0.95) {
      const tighter = wrap(text, narrow, measure);
      if (tighter.length > lines.length || tighter.some((l) => measure(l) > narrow)) break;
      lines = tighter;
    }
    return { size, lines, width: Math.max(...lines.map(measure)), height };
  }
  throw new Error(`This text is too long to fit on screen: "${text}"`);
};

// One shared size for a group, so that points or boxes look the same.
export const fitGroup = (texts: string[], o: FitOptions): Fitted[] => {
  const max = Math.min(...texts.map((t) => fitText(t, o).size));
  return texts.map((t) => fitText(t, { ...o, max }));
};
