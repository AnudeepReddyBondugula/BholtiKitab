import React from "react";
import { useCurrentFrame } from "remotion";
import { Appear, Heading, Lines, Page, useAppear } from "../parts";
import { fitGroup, textWidth } from "../text";
import { accent, contentWidth, theme } from "../theme";
import { revealAt } from "../timing";
import type { CodeScreen } from "../types";

const { sizes, weights, spacing, colors, fonts, lineHeight } = theme;
const HEADING = 90;
const NOTE = 150;
const PADDING = 32;
const WRAP_BELOW = 30; // Long lines continue on the next row instead of shrinking below this size.

// Breaks a long line at a space when it can. The rest is indented a little.
const splitLine = (line: string, columns: number) => {
  const pieces: string[] = [];
  let rest = line;
  while (rest.length > columns) {
    const space = rest.lastIndexOf(" ", columns);
    const cut = space > columns * 0.5 ? space + 1 : columns;
    pieces.push(rest.slice(0, cut));
    rest = `    ${rest.slice(cut)}`;
  }
  return [...pieces, rest];
};

const fitCode = (lines: string[], width: number, height: number) => {
  for (let size: number = sizes.code; size >= 8; size--) {
    const columns = Math.floor(width / textWidth("0", size, weights.normal, fonts.code));
    const rows = lines.map((l) => splitLine(l, columns).length);
    const total = rows.reduce((a, b) => a + b, 0);
    if (total * size * lineHeight.code <= height && (size <= WRAP_BELOW || total === lines.length)) return { size, columns, height: total * size * lineHeight.code };
  }
  throw new Error("This code is too long to fit on screen. Use a shorter part of it.");
};

const Band: React.FC<{ at: number; color: string; active: boolean }> = ({ at, color, active }) => {
  const p = useAppear(at);
  return (
    <>
      <div style={{ position: "absolute", inset: `0 ${-PADDING}px`, background: color, opacity: p * (active ? 0.24 : 0) }} />
      <div style={{ position: "absolute", top: 0, bottom: 0, left: -PADDING, width: 12, background: color, opacity: p }} />
    </>
  );
};

export const CodeScene: React.FC<{ screen: CodeScreen; length: number }> = ({ screen, length }) => {
  const frame = useCurrentFrame();
  const lines = screen.code.replace(/\t/g, "    ").split("\n");
  const top = spacing.top + HEADING + 24;
  const panelMax = theme.height - top - 24 - NOTE - 40;
  const { size, columns, height: codeHeight } = fitCode(lines, contentWidth - 2 * PADDING, panelMax - 2 * PADDING);
  // The panel and the note sit together, in the middle of the space below the heading.
  const panelHeight = codeHeight + 2 * PADDING;
  const panelTop = top + (panelMax - panelHeight) * 0.4;
  const noteTop = Math.min(theme.height - NOTE - 40, panelTop + panelHeight + 60);
  const starts = screen.highlights.map((_, i) => revealAt(i, screen.highlights.length, length, 0.15, 0.75));
  const active = starts.filter((s) => frame >= s).length - 1;
  const notes = fitGroup(screen.highlights.map((h) => h.note), { width: contentWidth - 70, height: NOTE, max: sizes.note, weight: weights.normal, maxLines: 2 });
  return (
    <Page>
      <Heading text={screen.heading} max={68} height={HEADING} />
      <Appear at={6} style={{ position: "absolute", left: spacing.side, top: panelTop, width: contentWidth }}>
        <div data-panel style={{ boxSizing: "border-box", width: contentWidth, padding: PADDING, background: colors.panel, borderRadius: 28, overflow: "hidden", fontFamily: fonts.code, fontSize: size, lineHeight: lineHeight.code, fontVariantLigatures: "none" }}>
          {lines.map((line, n) => {
            const mine = screen.highlights.map((h, i) => ({ i, has: h.lines.includes(n + 1) })).filter((h) => h.has);
            const lit = active < 0 || mine.some((h) => h.i === active);
            const pieces = splitLine(line, columns);
            return (
              <div key={n} style={{ position: "relative" }}>
                {mine.map((h) => (
                  <Band key={h.i} at={starts[h.i]} color={accent(h.i)} active={h.i === active} />
                ))}
                <div data-text style={{ position: "relative", whiteSpace: "pre", opacity: lit ? 1 : 0.55 }}>
                  {pieces.map((piece, k) => (
                    <div key={k}>{piece || " "}</div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Appear>
      {active >= 0 && (
        <Appear key={active} at={starts[active]} style={{ position: "absolute", left: spacing.side, top: noteTop, width: contentWidth, height: NOTE, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 26, height: Math.max(66, notes[active].height), borderRadius: 13, background: accent(active), marginRight: 44, flexShrink: 0 }} />
          <Lines fitted={notes[active]} />
        </Appear>
      )}
    </Page>
  );
};
