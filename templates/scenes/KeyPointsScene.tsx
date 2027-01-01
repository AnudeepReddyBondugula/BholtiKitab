import React from "react";
import { Appear, Heading, Lines, Page } from "../parts";
import { fitGroup } from "../text";
import { accent, contentWidth, theme } from "../theme";
import type { Reveal } from "../timing";
import type { PointsScreen } from "../types";

const { sizes, weights, spacing } = theme;
const MARK = 26;
const MARK_SPACE = 76;

export const KeyPointsScene: React.FC<{ screen: PointsScreen; reveal: Reveal }> = ({ screen, reveal }) => {
  const top = spacing.top + spacing.headingHeight + spacing.gap;
  const area = theme.height - top - spacing.bottom;
  const count = screen.points.length;
  const starts = reveal(screen.points, { from: 0.08, to: 0.78 });
  const rowHeight = Math.min(210, area / count);
  const texts = fitGroup(screen.points, { width: contentWidth - MARK_SPACE, height: rowHeight - 26, max: sizes.point, weight: weights.normal, maxLines: 2 });
  // The block is as wide as its longest line, and centred, so short points do not hang left.
  const blockWidth = MARK_SPACE + Math.max(...texts.map((t) => t.width));
  return (
    <Page>
      <Heading text={screen.heading} />
      {texts.map((text, i) => (
        <Appear
          key={i}
          at={starts[i]}
          style={{ position: "absolute", left: (theme.width - blockWidth) / 2, top: top + (area - rowHeight * count) / 2 + rowHeight * i, width: blockWidth, height: rowHeight, display: "flex", alignItems: "center" }}
        >
          <div style={{ width: MARK, height: Math.max(text.height, 70), borderRadius: MARK / 2, background: accent(i), marginRight: MARK_SPACE - MARK }} />
          <Lines fitted={text} />
        </Appear>
      ))}
    </Page>
  );
};
