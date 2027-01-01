import React, { useMemo } from "react";
import { layoutDiagram, type PlacedLink } from "../diagramLayout";
import { Appear, Heading, Lines, Page, useAppear } from "../parts";
import { accent, theme } from "../theme";
import type { Reveal } from "../timing";
import type { DiagramScreen } from "../types";

const { colors, line, motion, weights } = theme;

// The line is drawn from its start to its end, and then the arrow head appears.
const Link: React.FC<{ link: PlacedLink; at: number }> = ({ link, at }) => {
  const drawn = useAppear(at, motion.draw);
  const head = useAppear(at + motion.draw - 6, 8);
  const points = link.points.map((p) => ({ ...p }));
  const tip = points[points.length - 1];
  const before = points[points.length - 2];
  const length = Math.hypot(tip.x - before.x, tip.y - before.y) || 1;
  const dir = { x: (tip.x - before.x) / length, y: (tip.y - before.y) / length };
  const h = link.head;
  const end = { x: tip.x - dir.x * h * 0.8, y: tip.y - dir.y * h * 0.8 };
  const path = [...points.slice(0, -1), end].map((p, i) => `${i ? "L" : "M"}${p.x} ${p.y}`).join(" ");
  const corner = (side: number) => `${tip.x - dir.x * h + dir.y * side * h * 0.62} ${tip.y - dir.y * h - dir.x * side * h * 0.62}`;
  return (
    <g>
      <path d={path} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - drawn} opacity={drawn > 0 ? 1 : 0} fill="none" stroke={colors.text} strokeWidth={line.width} strokeLinejoin="round" />
      {h > 0 && <path d={`M${tip.x} ${tip.y} L${corner(1)} L${corner(-1)} Z`} fill={colors.text} opacity={head} />}
    </g>
  );
};

export const DiagramScene: React.FC<{ screen: DiagramScreen; reveal: Reveal }> = ({ screen, reveal }) => {
  const { boxes, boxText, links, labels, dense } = useMemo(() => layoutDiagram(screen), [screen]);
  // A link appears when it is spoken. Boxes come early, one by one, so the narration has
  // something to point at, and always before the first link that needs them.
  const label = (id: string) => screen.boxes.find((b) => b.id === id)!.label;
  const linkTimes = reveal(screen.arrows.map((a) => `${label(a.from)} ${label(a.to)} ${a.label ?? ""}`), { from: 0.45, to: 0.82, kind: "links" }).map((t) => Math.max(t, 24));
  const boxTimes = reveal(screen.boxes.map(() => ""), { from: 0.04, to: 0.3 });
  const boxAt = (id: string) => {
    const needed = linkTimes.filter((_, i) => screen.arrows[i].from === id || screen.arrows[i].to === id);
    return Math.max(0, Math.min(boxTimes[screen.boxes.findIndex((b) => b.id === id)], ...needed.map((t) => t - 16)));
  };
  return (
    <Page>
      <Heading text={screen.heading} height={dense ? 90 : undefined} max={dense ? 68 : undefined} />
      <svg width={theme.width} height={theme.height} style={{ position: "absolute" }}>
        {links.map((link, i) => (
          <Link key={i} link={link} at={linkTimes[i]} />
        ))}
      </svg>
      {labels.map((l) => (
        <Appear key={l.link} at={linkTimes[l.link] + 10} style={{ position: "absolute", left: l.x, top: l.y, width: l.w, height: l.h, textAlign: "center", background: l.onLine ? colors.background : undefined }}>
          <Lines fitted={l.text} />
        </Appear>
      ))}
      {boxes.map((b) => {
        const text = boxText[screen.boxes.indexOf(b.box)];
        return (
          <Appear
            key={b.box.id}
            at={boxAt(b.box.id)}
            style={{ position: "absolute", left: b.x, top: b.y, width: b.w, height: b.h, borderRadius: text.lines.length > 2 ? 36 : Math.min(80, b.h / 2), background: accent(b.color), color: colors.onAccent, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}
          >
            <Lines fitted={text} style={{ fontWeight: weights.bold }} />
          </Appear>
        );
      })}
    </Page>
  );
};
