"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { featured, projectHref, type Project } from "@/data/projects";
import { cursorLabel } from "@/lib/cursor";
import { createScrub, timecode, wrap, type Scrub } from "@/lib/scrub";
import { useProjectTransition } from "@/components/ProjectTransition";
import s from "./SelectedWork.module.css";

// Selected Work as a flatbed editor. A flat 35mm strip runs under a gate; the frame in the gate
// plays on the screen above, between a feed reel and a take-up reel that turn as the strip moves.
// The strip is endless: drag it, throw it, swipe sideways on a trackpad or shift + wheel, and it
// snaps to the nearest frame. Vertical wheel still scrolls the page; the section holds (pins)
// for one screen so there is time to play with it.

const COPIES = 5; // strip copies; the middle one is the real, focusable set
const SECONDS_PER_FRAME = 4;

export default function SelectedWork() {
  const open = useProjectTransition();
  const n = featured.length;
  const stage = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const belt = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const tc = useRef<HTMLSpanElement>(null);
  const scrub = useRef<Scrub | null>(null);
  const [active, setActive] = useState(0);
  const [settled, setSettled] = useState(true);

  useEffect(() => {
    const st = stage.current!, sp = strip.current!, bt = belt.current!;
    const cells = Array.from(bt.children) as HTMLElement[];
    let step = 1, last = -1, lastSettled = true;
    const measure = () => { step = cells[0]?.offsetWidth || 1; };
    measure();

    const sc = createScrub({
      drag: sp,
      wheel: st, // sideways swipes anywhere on the section move the strip
      wheelMode: "horizontal",
      step: () => step,
      count: () => n,
      onFrame(pos, moving) {
        const p = wrap(pos, n);
        // centre the frame under the gate; the middle copy sits under it at p = 0
        const gateX = sp.clientWidth / 2;
        const x = gateX - step / 2 - (Math.floor(COPIES / 2) * n + p) * step;
        bt.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
        // frames light up as they near the gate
        const mid = Math.floor(COPIES / 2) * n + p;
        for (let i = 0; i < cells.length; i++) {
          const d = Math.min(1, Math.abs(i - mid));
          cells[i].style.setProperty("--lit", (1 - d).toFixed(3));
        }
        st.style.setProperty("--spin", `${(pos * 48).toFixed(2)}deg`);
        if (tc.current) tc.current.textContent = timecode(p * SECONDS_PER_FRAME);
        const k = wrap(Math.round(pos), n);
        if (k !== last) { last = k; setActive(k); }
        if (!moving !== lastSettled) { lastSettled = !moving; setSettled(!moving); }
      },
    });
    scrub.current = sc;

    const ro = new ResizeObserver(() => { measure(); sc.set(sc.pos()); });
    ro.observe(sp);
    return () => { sc.destroy(); ro.disconnect(); scrub.current = null; };
  }, [n]);

  useEffect(() => () => cursorLabel.set(null), []);

  const current = featured[active];

  const openActive = () => {
    const r = screen.current?.getBoundingClientRect();
    if (!r) return;
    cursorLabel.set(null);
    open({ src: current.still, href: projectHref(current.slug), rect: { left: r.left, top: r.top, width: r.width, height: r.height } });
  };

  const onFrameClick = (i: number) => {
    if (i === active) openActive();
    else scrub.current?.goTo(i);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      scrub.current?.nudge(e.key === "ArrowRight" ? 1 : -1);
    }
  };

  return (
    <section className={s.work} aria-labelledby="work-title">
      <div ref={stage} className={s.stage}>
        <div className={s.head}>
          <div>
            <p className="eyebrow">Recent work</p>
            <h2 id="work-title" className="section-title">Selected work</h2>
          </div>
          <Link className="link" href="/studio">All work in Studio &#8594;</Link>
        </div>

        <div className={s.bed}>
          <span className={s.reelCol}><Reel /></span>
          <div
            ref={screen}
            className={s.screen}
            data-cursor="View"
            role="button"
            tabIndex={0}
            aria-label={`Open ${current.name}`}
            onClick={openActive}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), openActive())}
          >
            {featured.map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={p.slug} src={p.still} alt={i === active ? p.alt : ""} data-on={i === active || undefined} draggable={false} />
            ))}
            {settled && current.preview && (
              <video key={current.preview} src={current.preview} poster={current.still} muted loop playsInline autoPlay preload="auto" />
            )}
            <div className={s.hud} aria-hidden="true">
              <span className={s.tl}><b />Pgm <span ref={tc}>00:00:00:00</span></span>
              <span className={s.tr}>2.39 : 1</span>
            </div>
            <div className={s.info} aria-live="polite">
              <span className={s.count}>{String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>
              <p className={s.name} key={current.slug}>{current.name}</p>
              <Tags p={current} />
            </div>
          </div>
          <span className={s.reelCol}><Reel /></span>
        </div>

        <div className={s.deck}>
          <div className={s.gate} aria-hidden="true"><span>Gate</span></div>
          <div ref={strip} className={s.strip} data-cursor="Drag" tabIndex={0} onKeyDown={onKey}
            role="group" aria-roledescription="film strip" aria-label="Selected work. Drag, or use the arrow keys, to move the strip.">
            <div ref={belt} className={s.belt}>
              {Array.from({ length: COPIES }, (_, c) =>
                featured.map((p, i) => {
                  const real = c === Math.floor(COPIES / 2);
                  return (
                    <button
                      key={`${c}-${p.slug}`}
                      type="button"
                      className={s.cell}
                      data-cursor={i === active ? "View" : "Drag"}
                      aria-hidden={real ? undefined : true}
                      tabIndex={real ? 0 : -1}
                      aria-label={real ? `${p.name}, ${p.craft}, ${p.year}${i === active ? ", open project" : ""}` : undefined}
                      onClick={() => onFrameClick(i)}
                    >
                      <span className={s.edge}>
                        <span>ASQ 2.39 &#9656; {String(i + 1).padStart(2, "0")}A</span>
                        <span>{p.year}</span>
                      </span>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.still} alt="" loading="lazy" draggable={false} />
                      <span className={s.cellTags}>
                        <span className="tag" data-craft={p.craft}>{p.craft}</span>
                        <span className={s.client}>{p.client}</span>
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className={s.controls}>
          <div className={s.transport}>
            <button type="button" className={s.round} aria-label="Previous frame" onClick={() => scrub.current?.nudge(-1)}>&#8592;</button>
            <button type="button" className={s.round} aria-label="Next frame" onClick={() => scrub.current?.nudge(1)}>&#8594;</button>
            <span className={s.hint}>Drag the strip, swipe sideways or shift + scroll</span>
          </div>
          <button type="button" className="btn btn--solid" onClick={openActive}>
            View project <span className="btn__dot" aria-hidden="true">&#8599;</span>
          </button>
        </div>
      </div>
    </section>
  );
}

function Tags({ p }: { p: Project }) {
  return (
    <span className={s.tags}>
      <span className="tag" data-craft={p.craft}>{p.craft}</span>
      <span className="tag">{p.year}</span>
      <span className="tag">{p.client}</span>
    </span>
  );
}

// A flat split reel: flange with three windows over the wound film, turning with the strip.
function Reel() {
  const windows = [0, 120, 240];
  return (
    <svg className={s.reel} viewBox="-100 -100 200 200" aria-hidden="true">
      <circle r="97" className={s.wound} />
      <g className={s.spin}>
        <circle r="97" className={s.flange} />
        {windows.map((a) => (
          <path key={a} transform={`rotate(${a})`} className={s.window}
            d="M -22 -30 L 22 -30 Q 52 -48 58 -76 A 92 92 0 0 0 -58 -76 Q -52 -48 -22 -30 Z" />
        ))}
        <circle r="24" className={s.hub} />
        {windows.map((a) => <rect key={a} transform={`rotate(${a + 60})`} x="-3" y="-24" width="6" height="9" rx="1.5" className={s.notch} />)}
        <circle r="6" className={s.axle} />
        <circle r="92" className={s.rim} />
      </g>
    </svg>
  );
}
