"use client";

import { useEffect, useRef } from "react";
import { cursorLabel } from "@/lib/cursor";

// Viewfinder reticle cursor (desktop only).
// - Rest: four corner marks and a centre dot.
// - Links and buttons: the marks close around the element.
// - Labelled targets (data-cursor="View", or a label from the cursor store): the reticle
//   widens at the pointer and shows the label, as it does over the showreel.
// Chromatic split: three ghost reticles in green, aqua and blue follow on softer springs,
// so movement fans out colour fringes and rest stacks them back to one.

const HOVER = "a, button, [data-cursor]";
const SPRING = [0.085, 0.13, 0.2, 0.34]; // ghost blue, aqua, green, then the main reticle

type Box = { x: number; y: number; w: number; h: number };

export default function Reticle() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const fine = matchMedia("(pointer: fine)").matches;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine || reduced) return;

    document.documentElement.classList.add("cursor-on");
    const boxes = Array.from(el.querySelectorAll<HTMLElement>("[data-box]"));
    const labels = Array.from(el.querySelectorAll<HTMLElement>("em"));
    const state: Box[] = boxes.map(() => ({ x: -100, y: -100, w: 24, h: 24 }));
    let mx = -999, my = -999, over: Element | null = null, text = "", raf = 0;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      mx = e.clientX; my = e.clientY;
      el.classList.add("on");
    };
    const onOver = (e: PointerEvent) => {
      const t = e.target as Element | null;
      over = t && t.closest ? t.closest(HOVER) : null;
    };
    const onLeave = () => el.classList.remove("on");
    addEventListener("pointermove", onMove, { passive: true });
    addEventListener("pointerover", onOver, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);

    const loop = () => {
      if (over && !document.contains(over)) over = null;
      const domLabel = over?.getAttribute("data-cursor") || null;
      const label = domLabel || (!over ? cursorLabel.get() : null);
      let t: Box, mode: string;
      if (label) {
        const w = Math.max(96, label.length * 9 + 52);
        t = { x: mx - w / 2, y: my - 20, w, h: 40 }; mode = "label";
        if (label !== text) { text = label; labels.forEach((l) => (l.textContent = label)); }
      } else if (over) {
        const r = over.getBoundingClientRect(), p = 7;
        t = { x: r.left - p, y: r.top - p, w: r.width + p * 2, h: r.height + p * 2 }; mode = "hug";
      } else {
        t = { x: mx - 12, y: my - 12, w: 24, h: 24 }; mode = "rest";
      }
      el.dataset.mode = mode;
      state.forEach((b, i) => {
        const k = SPRING[i];
        b.x += (t.x - b.x) * k; b.y += (t.y - b.y) * k;
        b.w += (t.w - b.w) * k; b.h += (t.h - b.h) * k;
        const s = boxes[i].style;
        s.transform = `translate(${b.x.toFixed(1)}px,${b.y.toFixed(1)}px)`;
        s.width = `${b.w.toFixed(1)}px`; s.height = `${b.h.toFixed(1)}px`;
      });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.documentElement.classList.remove("cursor-on");
    };
  }, []);

  const box = (cls: string) => (
    <div className={`cur__box ${cls}`} data-box>
      <i /><i /><i /><i /><b /><em />
    </div>
  );

  return (
    <div className="cur" ref={root} aria-hidden="true">
      {box("cur__box--blue")}
      {box("cur__box--aqua")}
      {box("cur__box--green")}
      {box("cur__box--main")}
    </div>
  );
}
