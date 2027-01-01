import React from "react";
import { Appear, ColorStrip, Heading, Lines, Page } from "../parts";
import { fitGroup } from "../text";
import { accent, contentWidth, theme } from "../theme";
import type { Reveal } from "../timing";
import type { PointsScreen } from "../types";

const { sizes, weights, spacing, colors } = theme;
const CARD_GAP = 24;
const CARD_PADDING = 64;

export const RecapScene: React.FC<{ screen: PointsScreen; reveal: Reveal }> = ({ screen, reveal }) => {
  const top = spacing.top + spacing.headingHeight + 30;
  const area = theme.height - top - spacing.bottom - 30;
  const count = screen.points.length;
  const starts = reveal(screen.points, { from: 0.08, to: 0.78 });
  const cardHeight = Math.min(180, (area - CARD_GAP * (count - 1)) / count);
  const texts = fitGroup(screen.points, { width: contentWidth - 2 * CARD_PADDING, height: cardHeight - 12, max: sizes.point, weight: weights.bold, maxLines: 2 });
  const cardWidth = Math.max(1100, Math.max(...texts.map((t) => t.width)) + 2 * CARD_PADDING);
  const blockHeight = count * cardHeight + (count - 1) * CARD_GAP;
  return (
    <Page>
      <Heading text={screen.heading} />
      {texts.map((text, i) => (
        <Appear
          key={i}
          at={starts[i]}
          style={{ position: "absolute", left: (theme.width - cardWidth) / 2, top: top + (area - blockHeight) / 2 + i * (cardHeight + CARD_GAP), width: cardWidth, height: cardHeight, borderRadius: Math.min(60, cardHeight / 2), background: accent(i), color: colors.onAccent, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}
        >
          <Lines fitted={text} style={{ fontWeight: weights.bold }} />
        </Appear>
      ))}
      <ColorStrip />
    </Page>
  );
};
