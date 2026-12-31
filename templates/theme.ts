// The look of every video. Change colours, fonts, sizes and spacing here only.
export const theme = {
  width: 1920,
  height: 1080,
  fps: 30,
  colors: {
    background: "#0f2a26",
    panel: "#0a1d1a",
    text: "#f2f7f1",
    accents: ["#ff9f68", "#f7d154", "#7fd6c2", "#a9b8ff"], // one per row or point, in order
    onAccent: "#0b1f1c", // text on top of an accent colour
  },
  fonts: {
    main: '"Lexend Variable", sans-serif',
    code: '"JetBrains Mono Variable", monospace',
  },
  weights: { normal: 400, bold: 600 },
  // Largest sizes in px. Text shrinks only when it would not fit.
  sizes: { title: 158, subtitle: 66, heading: 86, point: 84, box: 64, arrowLabel: 46, code: 64, note: 58 },
  lineHeight: { title: 1.12, text: 1.2, code: 1.32 },
  spacing: { side: 130, top: 64, bottom: 64, gap: 48, headingHeight: 140, diagramSide: 90 },
  line: { width: 9, head: 38 },
  // Lengths in frames (30 = 1 second).
  motion: { appear: 14, draw: 20, slide: 26 },
} as const;

export const accent = (i: number) => theme.colors.accents[i % theme.colors.accents.length];
export const contentWidth = theme.width - 2 * theme.spacing.side;
export const diagramWidth = theme.width - 2 * theme.spacing.diagramSide;
