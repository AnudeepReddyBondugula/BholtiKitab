import React, { useLayoutEffect, useRef } from "react";
import { cancelRender, useCurrentFrame } from "remotion";
import { theme } from "./theme";

// A safety net. On the last frame of a scene, when everything has appeared, it
// stops the render if any text runs off the screen or touches other text.
export const LayoutCheck: React.FC<{ id: string; length: number; children: React.ReactNode }> = ({ id, length, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useCurrentFrame();
  useLayoutEffect(() => {
    if (frame !== length - 1 || !ref.current) return;
    // The preview scales the page, so compare with the real size of the page.
    const page = ref.current.getBoundingClientRect();
    const scale = page.width / theme.width;
    const texts = [...ref.current.querySelectorAll("[data-text]")].map((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return { text: el.textContent ?? "", r: range.getBoundingClientRect(), panel: el.closest("[data-panel]")?.getBoundingClientRect() };
    });
    const slack = 2 * scale;
    texts.forEach(({ text, r, panel }, i) => {
      const inside = panel ?? page;
      if (r.left < inside.left - slack || r.right > inside.right + slack || r.top < inside.top - slack || r.bottom > inside.bottom + slack)
        cancelRender(new Error(`Scene ${id}: this text runs outside its space: "${text}"`));
      for (const other of texts.slice(i + 1))
        if (r.left < other.r.right - slack && other.r.left < r.right - slack && r.top < other.r.bottom - slack && other.r.top < r.bottom - slack)
          cancelRender(new Error(`Scene ${id}: these texts overlap: "${text}" and "${other.text}"`));
    });
  }, [frame, id, length]);
  return (
    <div ref={ref} style={{ position: "absolute", inset: 0 }}>
      {children}
    </div>
  );
};
