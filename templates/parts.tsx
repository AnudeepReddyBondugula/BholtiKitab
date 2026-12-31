import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { accent, contentWidth, theme } from "./theme";
import { fitText, type Fitted } from "./text";

const { colors, fonts, weights, spacing, sizes, motion } = theme;

// 0 before frame `at`, then a smooth change to 1.
export const useAppear = (at: number, frames: number = motion.appear) =>
  interpolate(useCurrentFrame(), [at, at + frames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

export const Appear: React.FC<{ at: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ at, style, children }) => {
  const p = useAppear(at);
  return <div style={{ ...style, opacity: p, transform: `translateY(${(1 - p) * motion.slide}px)` }}>{children}</div>;
};

export const Page: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ background: colors.background, color: colors.text, fontFamily: fonts.main }}>{children}</AbsoluteFill>
);

// Text that was already measured, drawn line by line so the browser cannot re-wrap it.
export const Lines: React.FC<{ fitted: Fitted; lineHeight?: number; style?: React.CSSProperties }> = ({ fitted, lineHeight, style }) => (
  <div data-text style={{ fontSize: fitted.size, lineHeight: lineHeight ?? theme.lineHeight.text, whiteSpace: "pre", ...style }}>
    {fitted.lines.map((line, i) => (
      <div key={i}>{line}</div>
    ))}
  </div>
);

export const Heading: React.FC<{ text: string; max?: number; height?: number }> = ({ text, max = sizes.heading, height = spacing.headingHeight }) => {
  const fitted = fitText(text, { width: contentWidth, height, max, weight: weights.bold, maxLines: 2 });
  return (
    <Appear at={0} style={{ position: "absolute", left: spacing.side, top: spacing.top, width: contentWidth, height, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
      <Lines fitted={fitted} style={{ fontWeight: weights.bold }} />
    </Appear>
  );
};

// The four-colour strip that marks the first and last scene.
export const ColorStrip: React.FC = () => (
  <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 30, display: "flex" }}>
    {colors.accents.map((_, i) => (
      <div key={i} style={{ flex: 1, background: accent(i) }} />
    ))}
  </div>
);
