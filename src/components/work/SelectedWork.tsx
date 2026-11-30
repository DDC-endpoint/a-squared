"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { featured } from "@/data/projects";
import { cursorLabel } from "@/lib/cursor";
import { use3D } from "@/lib/use3D";
import { useProjectTransition } from "@/components/ProjectTransition";
import type { Rect } from "./FilmRibbon";
import s from "./SelectedWork.module.css";

const FilmRibbon = dynamic(() => import("./FilmRibbon"), { ssr: false });

export default function SelectedWork() {
  const three = use3D();
  const open = useProjectTransition();
  const root = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const [running, setRunning] = useState(false);
  const [index, setIndex] = useState(0);
  const [atEnd, setAtEnd] = useState(false);
  const n = featured.length;

  useEffect(() => {
    const el = root.current;
    if (!el || !three) return;
    const io = new IntersectionObserver(([e]) => setRunning(e.isIntersecting), { rootMargin: "20% 0px" });
    io.observe(el);
    let raf = 0, last = -1, end = false;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
      progress.current = p;
      const i = Math.round(p * (n - 1));
      if (i !== last) { last = i; setIndex(i); }
      if (p > 0.92 !== end) { end = p > 0.92; setAtEnd(end); }
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [three, n]);

  const select = useCallback(
    (i: number, rect: Rect) => {
      const p = featured[i];
      cursorLabel.set(null);
      open({ src: p.still, title: p.name, meta: `${p.client} · ${p.craft} · ${p.year}`, rect });
    },
    [open]
  );
  const hover = useCallback((i: number | null) => cursorLabel.set(i === null ? null : "View"), []);
  useEffect(() => () => cursorLabel.set(null), []);

  const current = featured[index];

  if (!three) {
    return (
      <section className={s.flat} aria-labelledby="work-title">
        <div className={s.head}>
          <h2 id="work-title" className={s.title}>Selected work</h2>
          <Link className={s.all} href="/studio">All work in Studio &#8594;</Link>
        </div>
        <div className={s.grid}>
          {featured.map((p, i) => (
            <button
              key={p.slug}
              type="button"
              className={s.card}
              data-cursor="View"
              onClick={(e) => {
                const r = e.currentTarget.querySelector("img")!.getBoundingClientRect();
                select(i, { left: r.left, top: r.top, width: r.width, height: r.height });
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.still} alt={p.alt} loading="lazy" />
              <span className={s.cardMeta}><span>{p.name}</span><span>{p.craft}, {p.year}</span></span>
            </button>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section ref={root} className={s.work} style={{ height: `calc(100vh + ${n * 55}vh)` }} aria-labelledby="work-title">
      <div className={s.stage}>
        <div className={s.head}>
          <h2 id="work-title" className={s.title}>Selected work</h2>
          <Link className={s.all} href="/studio">All work in Studio &#8594;</Link>
        </div>

        <div className={s.canvas}>
          <FilmRibbon items={featured} progress={progress} running={running} onHover={hover} onSelect={select} />
        </div>

        <div className={s.caption} aria-live="polite">
          <span className={s.count}>{String(index + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>
          <p className={s.name} key={current.slug}>{current.name}</p>
          <span className={s.meta}>{current.client} &middot; {current.craft} &middot; {current.year}</span>
        </div>

        <Link className={`btn ${s.endCta}`} href="/studio" data-on={atEnd || undefined} tabIndex={atEnd ? 0 : -1}>
          All work in Studio <span className="btn__dot" aria-hidden="true">&#8594;</span>
        </Link>

        {/* the frames are drawn in WebGL; these links keep them reachable by keyboard and screen readers */}
        <ul className="sr-only">
          {featured.map((p, i) => (
            <li key={p.slug}>
              <button
                type="button"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  select(i, { left: r.left, top: r.top, width: Math.max(r.width, 240), height: Math.max(r.height, 100) });
                }}
              >
                {p.name}, {p.craft}, {p.year}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
