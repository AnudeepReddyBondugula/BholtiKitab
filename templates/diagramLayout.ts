import { fitText, textWidth, type Fitted } from "./text";
import { diagramWidth, theme } from "./theme";
import type { Arrow, Box, DiagramScreen } from "./types";

// Works out where boxes, lines and labels go. The script gives only rows and an order.
type Point = { x: number; y: number };
export type Rect = { x: number; y: number; w: number; h: number };
export type PlacedBox = Rect & { box: Box; color: number };
export type PlacedLink = { arrow: Arrow; points: Point[]; head: number };
export type PlacedLabel = Rect & { text: Fitted; link: number; onLine: boolean };

const MOST_PER_LINE = 5; // A longer row continues on a second line, in the same colour.
const { spacing, sizes, weights, line } = theme;

const segments = (points: Point[]) => points.slice(1).map((b, i) => [points[i], b] as const);
const overlap = (a: Rect, b: Rect, pad = 0) =>
  a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad;
// Does the line from p to q touch the rectangle? (Clips the line against each side.)
const crosses = ([p, q]: readonly [Point, Point], r: Rect, pad: number) => {
  let from = 0, to = 1;
  const sides: [number, number, number, number][] = [
    [p.x, q.x - p.x, r.x - pad, r.x + r.w + pad],
    [p.y, q.y - p.y, r.y - pad, r.y + r.h + pad],
  ];
  for (const [start, step, low, high] of sides) {
    if (step === 0) {
      if (start < low || start > high) return false;
    } else {
      const a = (low - start) / step, b = (high - start) / step;
      from = Math.max(from, Math.min(a, b));
      to = Math.min(to, Math.max(a, b));
    }
  }
  return from <= to;
};

export const layoutDiagram = ({ boxes, arrows }: DiagramScreen) => {
  const self = arrows.find((a) => a.from === a.to);
  if (self) throw new Error(`The diagram template cannot draw an arrow from "${self.from}" to itself.`);

  // 1. Lines of boxes, from top to bottom.
  const rowNumbers = [...new Set(boxes.map((b) => b.row))].sort((a, b) => a - b);
  const rows: { boxes: Box[]; color: number }[] = [];
  rowNumbers.forEach((number, color) => {
    const all = boxes.filter((b) => b.row === number);
    const perLine = Math.ceil(all.length / Math.ceil(all.length / MOST_PER_LINE));
    for (let i = 0; i < all.length; i += perLine) rows.push({ boxes: all.slice(i, i + perLine), color });
  });
  const place = new Map<string, { r: number; i: number }>();
  rows.forEach((row, r) => row.boxes.forEach((b, i) => place.set(b.id, { r, i })));

  // 2. Sizes. More rows means smaller boxes and gaps.
  const dense = rows.length > 5;
  const top = dense ? 166 : spacing.top + spacing.headingHeight + 40;
  const height = theme.height - top - (dense ? 36 : spacing.bottom);
  const smallestGap = rows.length <= 4 ? 100 : rows.length <= 6 ? 62 : 36;
  const boxH = Math.min(170, (height - smallestGap * (rows.length - 1)) / rows.length);
  const gapY = rows.length > 1 ? Math.min(230, (height - boxH * rows.length) / (rows.length - 1)) : 0;
  // A row needs wider gaps when neighbours in it are linked, and more when the link has a label.
  const leastGap = rows.map((row, r) => {
    const sideways = arrows.filter((a) => place.get(a.from)!.r === r && place.get(a.to)!.r === r && Math.abs(place.get(a.from)!.i - place.get(a.to)!.i) === 1);
    if (sideways.length === 0) return 48;
    if (sideways.some((a) => a.label)) return row.boxes.length <= 3 ? 260 : row.boxes.length === 4 ? 170 : 120;
    return row.boxes.length <= 4 ? 110 : 80;
  });
  const boxW = Math.min(540, ...rows.map((row, r) => (diagramWidth - leastGap[r] * (row.boxes.length - 1)) / row.boxes.length));
  const natural = rows.map((row, r) => Math.max(leastGap[r], Math.min(leastGap[r] >= 170 ? 280 : 170, (diagramWidth - boxW * row.boxes.length) / Math.max(1, row.boxes.length - 1))));
  // Every row is spread over the width of the widest one, so a box sits above or below its group.
  const span = Math.max(...rows.map((row, r) => row.boxes.length * (boxW + natural[r])));
  const gaps = rows.map((row) => span / row.boxes.length - boxW);
  const blockTop = top + (height - boxH * rows.length - gapY * (rows.length - 1)) / 2;

  const placed: PlacedBox[] = rows.flatMap((row, r) => {
    const width = row.boxes.length * boxW + (row.boxes.length - 1) * gaps[r];
    return row.boxes.map((box, i) => ({ box, color: row.color, x: (theme.width - width) / 2 + i * (boxW + gaps[r]), y: blockTop + r * (boxH + gapY), w: boxW, h: boxH }));
  });
  const at = new Map(placed.map((p) => [p.box.id, p]));
  const middle = (id: string) => at.get(id)!.x + boxW / 2;

  // 3. A route for each link. It passes between the boxes of any row on its way.
  type Route = { via: Point[]; start: "up" | "down" | "side"; end: "up" | "down" | "side" };
  const usedGaps = new Map<string, number>();
  let lanes = 0;
  const shift = (key: string) => {
    const n = usedGaps.get(key) ?? 0;
    usedGaps.set(key, n + 1);
    return (n % 2 ? 1 : -1) * Math.ceil(n / 2) * 15;
  };
  const routes = arrows.map((arrow): Route => {
    const f = place.get(arrow.from)!, t = place.get(arrow.to)!;
    if (f.r === t.r) {
      if (Math.abs(f.i - t.i) === 1) return { via: [], start: "side", end: "side" };
      const y = at.get(arrow.from)!.y - (rows.length === 1 ? 90 : Math.min(60, gapY * 0.45)) - 14 * (lanes++ % 3);
      return { via: [{ x: middle(arrow.from), y }, { x: middle(arrow.to), y }], start: "up", end: "up" };
    }
    const down = t.r > f.r;
    const via: Point[] = [];
    let x = middle(arrow.from);
    for (let r = f.r + (down ? 1 : -1); r !== t.r; r += down ? 1 : -1) {
      const row = placed.filter((p) => place.get(p.box.id)!.r === r);
      const last = row[row.length - 1];
      const left = Math.abs(t.r - r) + 1;
      const wanted = x + (middle(arrow.to) - x) / left;
      const openings = [row[0].x - 45, last.x + last.w + 45, ...row.slice(1).map((p) => p.x - gaps[r] / 2)];
      const best = openings.reduce((a, b) => (Math.abs(b - wanted) < Math.abs(a - wanted) ? b : a));
      x = best + shift(`${r}:${Math.round(best)}`);
      const edges = [row[0].y - 8, row[0].y + boxH + 8];
      via.push(...(down ? edges : edges.reverse()).map((y) => ({ x, y })));
    }
    return { via, start: down ? "down" : "up", end: down ? "up" : "down" };
  });

  // 4. Spread the ends along each box edge, so lines do not all meet at one point.
  type End = { link: number; which: "start" | "end"; toward: number };
  const ends = new Map<string, End[]>();
  routes.forEach((route, link) => {
    const { from, to } = arrows[link];
    const add = (id: string, side: string, end: End) => ends.set(`${id}|${side}`, [...(ends.get(`${id}|${side}`) ?? []), end]);
    const sideOf = (id: string, other: string) => (middle(other) > middle(id) ? "right" : "left");
    add(from, route.start === "side" ? sideOf(from, to) : route.start, { link, which: "start", toward: route.via[0]?.x ?? middle(to) });
    add(to, route.end === "side" ? sideOf(to, from) : route.end, { link, which: "end", toward: route.via[route.via.length - 1]?.x ?? middle(from) });
  });
  const anchors = arrows.map(() => ({}) as { start: Point; end: Point });
  ends.forEach((list, key) => {
    const [id, side] = key.split("|");
    const box = at.get(id)!;
    list.sort((a, b) => a.toward - b.toward || a.link - b.link);
    const vertical = side === "up" || side === "down";
    const room = vertical ? boxW * 0.66 : boxH * 0.5;
    const step = list.length > 1 ? Math.min(vertical ? 110 : 50, room / (list.length - 1)) : 0;
    list.forEach((end, i) => {
      const offset = (i - (list.length - 1) / 2) * step;
      anchors[end.link][end.which] = vertical
        ? { x: box.x + boxW / 2 + offset, y: side === "up" ? box.y - 10 : box.y + boxH + 10 }
        : { x: side === "left" ? box.x - 10 : box.x + boxW + 10, y: box.y + boxH / 2 + offset };
    });
  });
  const links: PlacedLink[] = arrows.map((arrow, i) => {
    const { start, end } = anchors[i];
    const { via, start: side } = routes[i];
    const sameRow = side === "up" && routes[i].end === "up";
    const points = sameRow ? [start, { x: start.x, y: via[0].y }, { x: end.x, y: via[1].y }, end] : [start, ...via, end];
    return { arrow, points, head: arrow.style === "arrow" ? Math.min(line.head, (sameRow ? Math.abs(end.y - via[1].y) * 1.4 : side === "side" ? gaps[place.get(arrow.from)!.r] : gapY) * 0.45) : 0 };
  });

  // 5. Box text, all in one size.
  const padding = boxW < 320 ? 18 : 28;
  const fit = (max: number) => boxes.map((b) => fitText(b.label, { width: boxW - 2 * padding, height: boxH * (dense ? 0.95 : 0.84), max, weight: weights.bold, maxLines: 4 }));
  const boxText = fit(Math.min(...fit(sizes.box).map((f) => f.size)));

  // 6. Labels. Try places beside each line, then on it, until one is free.
  const labels: PlacedLabel[] = [];
  const allSegments = links.map((l) => segments(l.points));
  // Labels must also stay clear of arrow heads.
  const heads: Rect[] = links.flatMap(({ points, head }) => {
    const [p, q] = [points[points.length - 2], points[points.length - 1]];
    const length = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const c = { x: q.x - ((q.x - p.x) / length) * head * 0.5, y: q.y - ((q.y - p.y) / length) * head * 0.5 };
    return head ? [{ x: c.x - head * 0.62, y: c.y - head * 0.62, w: head * 1.24, h: head * 1.24 }] : [];
  });
  const screen = { left: 24, right: theme.width - 24, top: top - 34, bottom: theme.height - 12 };
  arrows.forEach((arrow, link) => {
    if (!arrow.label) return;
    const sideLink = routes[link].start === "side";
    const room = sideLink ? gaps[place.get(arrow.from)!.r] - 16 : 700;
    const own = [...allSegments[link]].sort((a, b) => Math.hypot(b[1].x - b[0].x, b[1].y - b[0].y) - Math.hypot(a[1].x - a[0].x, a[1].y - a[0].y));
    // First try spots that leave most of the line visible, then any free spot.
    for (const [scale, mayHide] of [[1, 0.4], [0.85, 0.4], [0.72, 0.4], [0.85, 1], [0.6, 1], [0.5, 1]]) {
      const max = Math.min(sizes.arrowLabel, sideLink ? 40 : rows.length === 1 ? 40 : Math.max(26, gapY * 0.6)) * scale;
      for (const maxLines of [1, 2, 4]) {
        let text: Fitted;
        try {
          // For two or more lines, the space must be narrower than the whole label.
          const oneLine = textWidth(arrow.label, max, weights.normal);
          const longestWord = Math.max(...arrow.label.split(/\s+/).map((word) => textWidth(word, max, weights.normal)));
          const width = maxLines === 1 ? room : Math.min(room, Math.max(longestWord + 2, oneLine * (maxLines === 2 ? 0.68 : 0.45)));
          text = fitText(arrow.label, { width, height: 200, max: Math.round(max), weight: weights.normal, maxLines });
        } catch {
          continue;
        }
        if (text.size < Math.round(max)) continue;
        const w = text.width, h = text.height;
        for (const onLine of [false, true])
          for (const [p, q] of own)
            for (const t of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8]) {
              const c = { x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t };
              const flat = Math.abs(q.x - p.x) > 2 * Math.abs(q.y - p.y);
              const hidden = Math.min(w / (Math.abs(q.x - p.x) || 1), h / (Math.abs(q.y - p.y) || 1));
              if (onLine && hidden > mayHide) continue;
              const slack = Math.abs((q.x - p.x) / (q.y - p.y || 1)) * (h / 2);
              const spots: Rect[] = onLine
                ? [{ x: c.x - w / 2 - 10, y: c.y - h / 2, w: w + 20, h }]
                : flat
                  ? [{ x: c.x - w / 2, y: c.y - h - 12, w, h }, { x: c.x - w / 2, y: c.y + 12, w, h }]
                  : [{ x: c.x + 24 + slack, y: c.y - h / 2, w, h }, { x: c.x - w - 24 - slack, y: c.y - h / 2, w, h }];
              for (const spot of spots) {
                const free =
                  spot.x >= screen.left && spot.x + spot.w <= screen.right && spot.y >= screen.top && spot.y + spot.h <= screen.bottom &&
                  !placed.some((b) => overlap(spot, b, 3)) &&
                  !heads.some((h) => overlap(spot, h, 4)) &&
                  !labels.some((l) => overlap(spot, l, 10)) &&
                  !allSegments.some((s, i) => !(onLine && i === link) && s.some((seg) => crosses(seg, spot, 7)));
                if (free) {
                  labels.push({ ...spot, text, link, onLine });
                  return;
                }
              }
            }
      }
    }
    throw new Error(`No free space for the arrow label "${arrow.label}". Use fewer or shorter labels, or fewer rows.`);
  });
  return { boxes: placed, boxText, links, labels, dense };
};
