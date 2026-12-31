import React from "react";
import { Appear, ColorStrip, Lines, Page } from "../parts";
import { fitText } from "../text";
import { accent, contentWidth, theme } from "../theme";
import type { TitleScreen } from "../types";

const { sizes, weights, lineHeight } = theme;

export const TitleScene: React.FC<{ screen: TitleScreen }> = ({ screen }) => {
  const heading = fitText(screen.heading, { width: contentWidth, height: 620, max: sizes.title, weight: weights.bold, lineHeight: lineHeight.title, maxLines: 4 });
  const sub = screen.subheading && fitText(screen.subheading, { width: contentWidth, height: 170, max: sizes.subtitle, weight: weights.normal, maxLines: 2 });
  return (
    <Page>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 48 }}>
        <Appear at={0}>
          <Lines fitted={heading} lineHeight={lineHeight.title} style={{ fontWeight: weights.bold }} />
        </Appear>
        {sub && (
          <Appear at={20} style={{ color: accent(1) }}>
            <Lines fitted={sub} />
          </Appear>
        )}
      </div>
      <ColorStrip />
    </Page>
  );
};
