"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { CRAFTS, projectHref, projects, type Craft } from "@/data/projects";
import { cursorLabel } from "@/lib/cursor";
import { use3D, useNarrow } from "@/lib/use3D";
import { useProjectTransition } from "@/components/ProjectTransition";
import type { Rect } from "./TimelineTracks";
import s from "./StudioTimeline.module.css";

const TimelineTracks = dynamic(() => import("./TimelineTracks"), { ssr: false });

// Studio as an edit suite: a monitor showing the project under the playhead, an inspector, and
// three film tracks below (V1 Film, V2 Photography, V3 Design). Scroll scrubs the sequence; when
// scrolling stops the playhead eases onto the nearest clip. Solo a track to see one craft.

const SECONDS_PER_CLIP = 4;
const SCROLL_PER_CLIP = 40; // vh of scroll per clip
const TRACK_NAMES = ["V1", "V2", "V3"];

// the sequence interleaves the crafts, so every track carries clips along the whole edit
function interleave() {
  const lanes = CRAFTS.map((c) => projects.map((p, i) => (p.craft === c ? i : -1)).filter((i) => i >= 0));
  const out: number[] = [];
  for (let k = 0; out.length < projects.length; k++) lanes.forEach((l) => l[k] !== undefined && out.push(l[k]));
  return out;
}
const ORDER = interleave();
const COUNTS = Object.fromEntries(CRAFTS.map((c) => [c, projects.filter((p) => p.craft === c).length])) as Record<Craft, number>;

const tc = (secs: number) => {
  const f = Math.floor((secs % 1) * 24), t = Math.floor(secs);
  const p = (n: number) => String(n).padStart(2, "0");
  return `00:${p(Math.floor(t / 60))}:${p(t % 60)}:${p(f)}`;
};

export default function StudioTimeline() {
  const three = use3D();
  const narrow = useNarrow();
  const open = useProjectTransition();
  const [soloPick, setSolo] = useState<Craft | null>(null);
  const solo = narrow ? soloPick ?? "Film" : soloPick;

  const seq = useMemo(() => ORDER.filter((i) => !solo || projects[i].craft === solo), [solo]);
  const slots = useMemo(() => projects.map((_, i) => { const k = seq.indexOf(i); return k === -1 ? null : k; }), [seq]);
  const n = seq.length;

  const root = useRef<HTMLElement>(null);
  const monitor = useRef<HTMLDivElement>(null);
  const timeline = useRef<HTMLDivElement>(null);
  const tcRef = useRef<HTMLSpanElement>(null);
  const progress = useRef(0);
  const frozen = useRef(false);
  const [slot, setSlot] = useState(0);
  const [running, setRunning] = useState(false);
  const [trackYs, setTrackYs] = useState<(number | null)[]>([null, null, null]);
  const [pick, setPick] = useState(0); // fallback (no 3D): the clicked clip

  const activeIndex = three ? seq[Math.min(slot, n - 1)] : seq[Math.min(pick, n - 1)];
  const active = projects[activeIndex];

  // scroll -> progress, playhead snapping, arrow keys and drag scrubbing
  useEffect(() => {
    const el = root.current;
    if (!el || !three) return;
    const io = new IntersectionObserver(([e]) => setRunning(e.isIntersecting), { rootMargin: "10% 0px" });
    io.observe(el);

    const span = () => el.offsetHeight - innerHeight;
    const topAbs = () => el.getBoundingClientRect().top + scrollY;
    const yFor = (k: number) => topAbs() + (n > 1 ? k / (n - 1) : 0) * span();
    const pinned = () => { const r = el.getBoundingClientRect(); return r.top <= 1 && r.bottom >= innerHeight - 1; };
    const go = (y: number, immediate = false) => {
      const l = window.__lenis;
      if (l) l.scrollTo(y, immediate ? { immediate: true } : { duration: 0.35 });
      else window.scrollTo({ top: y, behavior: immediate ? "auto" : "smooth" });
    };

    let raf = 0, last = -1, lastY = scrollY, lastChange = performance.now(), snapping = false, dragging = false;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (frozen.current) { lastChange = now; return; } // a track change is re-laying out the page
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / span()));
      progress.current = p;
      const f = p * (n - 1);
      const k = Math.round(f);
      if (k !== last) { last = k; setSlot(k); }
      if (tcRef.current) tcRef.current.textContent = tc(f * SECONDS_PER_CLIP);

      if (scrollY !== lastY) { lastY = scrollY; lastChange = now; }
      if (!snapping && !dragging && pinned() && now - lastChange > 160 && Math.abs(f - k) > 0.01 && window.__lenis) {
        snapping = true;
        go(yFor(k));
        window.setTimeout(() => { snapping = false; lastChange = performance.now(); }, 420);
      }
    };
    raf = requestAnimationFrame(loop);

    const onKey = (e: KeyboardEvent) => {
      if (!pinned() || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
      if ((e.target as Element)?.closest?.("input, textarea")) return;
      e.preventDefault();
      const k = Math.round(progress.current * (n - 1)) + (e.key === "ArrowRight" ? 1 : -1);
      go(yFor(Math.max(0, Math.min(n - 1, k))));
    };
    addEventListener("keydown", onKey);

    // drag the timeline sideways to scrub (mouse, pen, and horizontal touch swipes)
    const tl = timeline.current;
    let sx = 0, sy = 0, startScroll = 0, axis: "x" | "y" | null = null;
    const down = (e: PointerEvent) => { sx = e.clientX; sy = e.clientY; startScroll = scrollY; axis = null; dragging = true; };
    const move = (e: PointerEvent) => {
      if (!dragging || !tl) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (!axis && Math.hypot(dx, dy) > 6) axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (axis !== "x") return;
      const pxPerClip = tl.clientWidth / (narrow ? 1.9 : 4.4);
      const perClip = n > 1 ? span() / (n - 1) : 0;
      go(startScroll - (dx / pxPerClip) * perClip, true);
    };
    const up = () => { dragging = false; lastChange = performance.now(); };
    tl?.addEventListener("pointerdown", down);
    addEventListener("pointermove", move, { passive: true });
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      removeEventListener("keydown", onKey);
      tl?.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
    };
  }, [three, n, narrow]);

  // soloing re-spaces the edit: keep the current project under the playhead if it stays
  const prevActive = useRef(activeIndex);
  useEffect(() => { prevActive.current = activeIndex; }, [activeIndex]);
  const changeSolo = (c: Craft | null) => {
    const keep = prevActive.current;
    const nextSeq = ORDER.filter((i) => !c || projects[i].craft === c);
    const k = Math.max(0, nextSeq.indexOf(keep));
    // hold the playhead on the kept clip while the section's height changes underneath it
    frozen.current = true;
    progress.current = nextSeq.length > 1 ? k / (nextSeq.length - 1) : 0;
    setSolo(c);
    setPick(k);
    setSlot(k);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = root.current;
      if (el) {
        const y = el.getBoundingClientRect().top + scrollY + progress.current * (el.offsetHeight - innerHeight);
        // Lenis caches the page height; re-measure first or it clamps a now-taller page
        if (window.__lenis) { window.__lenis.resize(); window.__lenis.scrollTo(y, { immediate: true, force: true }); } else window.scrollTo(0, y);
      }
      requestAnimationFrame(() => { frozen.current = false; });
    }));
  };

  const meta = (i: number) => `${projects[i].client} · ${projects[i].craft} · ${projects[i].year}`;
  const openFrom = useCallback((i: number, rect: Rect) => {
    cursorLabel.set(null);
    open({ src: projects[i].still, href: projectHref(projects[i].slug), rect });
  }, [open]);
  const openMonitor = () => {
    const r = monitor.current?.getBoundingClientRect();
    if (r) openFrom(activeIndex, { left: r.left, top: r.top, width: r.width, height: r.height });
  };
  const hover = useCallback((i: number | null) => cursorLabel.set(i === null ? null : "View"), []);
  useEffect(() => () => cursorLabel.set(null), []);

  return (
    <section
      ref={root}
      className={s.studio}
      style={three ? { height: `calc(100vh + ${Math.max(1, n - 1) * SCROLL_PER_CLIP}vh)` } : undefined}
      aria-labelledby="studio-title"
      data-flat={three ? undefined : ""}
    >
      <div className={s.stage}>
        <h1 id="studio-title" className="sr-only">Studio: all work</h1>

        <div className={s.top}>
          <Monitor ref={monitor} index={activeIndex} tcRef={tcRef} onOpen={openMonitor} />

          <div className={s.inspector} aria-live="polite">
            <span className={s.count}>
              {String((three ? slot : pick) + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
            </span>
            <p className={s.name} key={active.slug}>{active.name}</p>
            <dl className={s.facts}>
              <div><dt>Client</dt><dd>{active.client}</dd></div>
              <div><dt>Craft</dt><dd>{active.craft}</dd></div>
              <div><dt>Year</dt><dd>{active.year}</dd></div>
            </dl>
            <button className="btn btn--solid" type="button" onClick={openMonitor}>
              View project <span className="btn__dot" aria-hidden="true">&#8599;</span>
            </button>
          </div>
        </div>

        {narrow && (
          <div className={s.tabs} role="group" aria-label="Show one craft">
            {CRAFTS.map((c, t) => (
              <button key={c} type="button" className={s.tab} aria-pressed={solo === c} onClick={() => changeSolo(c)}>
                <b>{TRACK_NAMES[t]}</b> {c}
              </button>
            ))}
          </div>
        )}

        {three ? (
          <div ref={timeline} className={s.timeline}>
            <TimelineTracks
              projects={projects}
              slots={slots}
              count={n}
              progress={progress}
              running={running}
              narrow={narrow}
              tracks={solo ? 1 : CRAFTS.length}
              onHover={hover}
              onSelect={openFrom}
              onTracks={setTrackYs}
            />
            <div className={s.playhead} aria-hidden="true"><span /></div>
            {!narrow && (
              <div className={s.labels} role="group" aria-label="Select a track">
                {CRAFTS.map((c, t) =>
                  trackYs[t] === null ? null : (
                    <div key={c} className={s.label} style={{ top: trackYs[t]! }}>
                      <b>{TRACK_NAMES[t]}</b>
                      <span>{c}</span>
                      <sup>{COUNTS[c]}</sup>
                      <button
                        type="button"
                        className={s.solo}
                        aria-pressed={solo === c}
                        aria-label={solo === c ? "Show all tracks" : `Select ${c}`}
                        onClick={() => changeSolo(solo === c ? null : c)}
                      >
                        {solo === c ? "Show all" : "Select"}
                      </button>
                    </div>
                  )
                )}
              </div>
            )}
            <ol className="sr-only">
              {seq.map((i) => (
                <li key={projects[i].slug}>
                  <button type="button" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); openFrom(i, { left: r.left, top: r.top, width: Math.max(r.width, 240), height: Math.max(r.height, 100) }); }}>
                    {projects[i].name}, {meta(i)}
                  </button>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <div className={s.flatTracks}>
            {CRAFTS.filter((c) => !solo || c === solo).map((c) => (
              <div key={c} className={s.flatTrack}>
                <div className={s.flatLabel}><b>{TRACK_NAMES[CRAFTS.indexOf(c)]}</b> {c}</div>
                <div className={s.flatClips}>
                  {seq.filter((i) => projects[i].craft === c).map((i) => (
                    <button key={projects[i].slug} type="button" className={s.flatClip} data-on={i === activeIndex ? "" : undefined} data-cursor="View" onClick={() => setPick(seq.indexOf(i))}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={projects[i].still} alt="" loading="lazy" />
                      <span>{projects[i].name}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

// The monitor: a 2.39:1 programme frame. Film projects play their preview; the rest step through
// the still and gallery. Readouts stay inside the frame.
function Monitor({ ref, index, tcRef, onOpen }: { ref: React.Ref<HTMLDivElement>; index: number; tcRef: React.Ref<HTMLSpanElement>; onOpen: () => void }) {
  const p = projects[index];
  const frames = useMemo(() => [{ src: p.still, fit: "cover" as const }, ...p.gallery.map((g) => ({ src: g.src, fit: "contain" as const }))], [p]);
  const [frame, setFrame] = useState({ slug: p.slug, i: 0 });
  const i = frame.slug === p.slug ? frame.i : 0;

  useEffect(() => {
    if (p.preview || frames.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setFrame((f) => ({ slug: p.slug, i: f.slug === p.slug ? (f.i + 1) % frames.length : 1 })), 2400);
    return () => window.clearInterval(t);
  }, [p, frames.length]);

  return (
    <div ref={ref} className={s.monitor} data-cursor="View" onClick={onOpen} role="button" tabIndex={0} aria-label={`Open ${p.name}`}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}>
      {frames.map((f, k) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={f.src} src={f.src} alt={k === 0 ? p.alt : ""} data-fit={f.fit} data-on={k === i ? "" : undefined} />
      ))}
      {p.preview && <video key={p.preview} src={p.preview} poster={p.still} muted loop playsInline autoPlay preload="auto" />}
      <div className={s.hud} aria-hidden="true">
        <span className={s.tl}><b />Pgm</span>
        <span className={s.tc}>{p.name}</span>
        <span className={s.tr}>2.39 : 1</span>
        <span ref={tcRef} className={s.bl}>00:00:00:00</span>
        <span className={s.br}>{p.craft} &middot; {p.year}</span>
      </div>
    </div>
  );
}
