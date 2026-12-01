"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CRAFTS, projectHref, projects, type Craft, type Project } from "@/data/projects";
import { cursorLabel } from "@/lib/cursor";
import { createScrub, timecode, wrap, type Scrub } from "@/lib/scrub";
import { useProjectTransition } from "@/components/ProjectTransition";
import s from "./StudioTimeline.module.css";

// Studio as an edit suite that fills the screen and never scrolls. Above: a photo-editor layout
// (craft modules, navigator and project list, the viewer, a histogram and the project's facts).
// Below: a flat edit timeline with three video tracks (V1 Film, V2 Photography, V3 Design) and two
// audio tracks. The playhead stays in the middle; the edit loops endlessly underneath it. Drag,
// wheel, trackpad or arrow keys move the edit, and it snaps to the nearest clip. The clip under
// the playhead plays in the viewer.

const SECONDS_PER_CLIP = 4;
const TRACKS: { id: string; craft: Craft }[] = [
  { id: "V3", craft: "Design" },
  { id: "V2", craft: "Photography" },
  { id: "V1", craft: "Film" },
];

// the edit interleaves the crafts, so every track carries clips along the whole sequence
function interleave() {
  const lanes = CRAFTS.map((c) => projects.map((p, i) => (p.craft === c ? i : -1)).filter((i) => i >= 0));
  const out: number[] = [];
  for (let k = 0; out.length < projects.length; k++) lanes.forEach((l) => l[k] !== undefined && out.push(l[k]));
  return out;
}
const ORDER = interleave();
const COUNTS = Object.fromEntries(CRAFTS.map((c) => [c, projects.filter((p) => p.craft === c).length])) as Record<Craft, number>;
const YEARS = [Math.min(...projects.map((p) => p.year)) - 1, Math.max(...projects.map((p) => p.year))];

// audio: long clips across the loop, in slots
function audioClips(n: number, offset: number) {
  const out: { at: number; len: number }[] = [];
  const lens = [4, 3, 5, 2, 4, 3];
  let at = offset % Math.max(1, n), i = 0;
  if (at > 0) out.push({ at: 0, len: at });
  while (at < n) { const len = Math.min(lens[i++ % lens.length], n - at); out.push({ at, len }); at += len; }
  return out;
}

// a waveform tile, the same every render
const WAVE = (() => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const bars = Array.from({ length: 60 }, (_, i) => {
    const h = 2 + Math.round((0.25 + 0.75 * Math.abs(Math.sin(i * 0.37)) * rnd()) * 14);
    return `<rect x='${i * 2}' y='${16 - h}' width='1' height='${h * 2}'/>`;
  }).join("");
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 32' preserveAspectRatio='none'><g fill='rgba(242,242,239,0.42)'>${bars}</g></svg>`)}")`;
})();

type Layout = { step: number; before: number; copies: number };
const START_LAYOUT: Layout = { step: 150, before: 1, copies: 3 };

export default function StudioTimeline() {
  const open = useProjectTransition();
  const [solo, setSolo] = useState<Craft | null>(null);
  const seq = useMemo(() => ORDER.filter((i) => !solo || projects[i].craft === solo), [solo]);
  const n = seq.length;

  const root = useRef<HTMLElement>(null);
  const lanes = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const tcRef = useRef<HTMLSpanElement>(null);
  const scrub = useRef<Scrub | null>(null);
  const seqRef = useRef(seq);
  const layoutRef = useRef<Layout>(START_LAYOUT);
  const [layout, setLayout] = useState<Layout>(START_LAYOUT);
  const [activeSlug, setActiveSlug] = useState(projects[ORDER[0]].slug);
  const [settled, setSettled] = useState(true);
  const [collapsed, setCollapsed] = useState<Craft[]>([]);

  const active = projects.find((p) => p.slug === activeSlug)!;
  const activeSlot = Math.max(0, seq.indexOf(projects.indexOf(active)));

  // the page is a fixed edit suite: no page scroll while it is open
  useEffect(() => {
    const html = document.documentElement;
    html.classList.add("locked");
    window.__lenis?.stop();
    window.scrollTo(0, 0);
    return () => {
      html.classList.remove("locked");
      window.__lenis?.start();
    };
  }, []);

  // draw the edit at a position (in clips)
  const draw = useCallback((pos: number) => {
    const ln = lanes.current, ly = layer.current;
    if (!ln || !ly) return;
    const { step, before } = layoutRef.current, count = seqRef.current.length;
    const p = wrap(pos, count);
    const x = ln.clientWidth / 2 - step / 2 - (before * count + p) * step;
    ly.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    if (tcRef.current) tcRef.current.textContent = timecode(p * SECONDS_PER_CLIP);
  }, []);

  // measure: clip width and how many loop copies cover the lanes either side of the playhead
  const measure = useCallback(() => {
    const ln = lanes.current;
    if (!ln) return;
    const w = ln.clientWidth, count = seqRef.current.length;
    const step = Math.round(Math.max(96, Math.min(200, w / (w < 560 ? 3.2 : 7.5))));
    const loop = count * step, half = w / 2;
    const before = Math.ceil(half / loop) + 1;
    const next = { step, before, copies: before + 2 + Math.ceil(half / loop) };
    const cur = layoutRef.current;
    if (next.step !== cur.step || next.before !== cur.before || next.copies !== cur.copies) {
      layoutRef.current = next;
      setLayout(next);
    }
  }, []);

  useEffect(() => {
    const ln = lanes.current!, rt = root.current!;
    measure();
    let lastSlug = "", lastSettled = true;
    const sc = createScrub({
      drag: ln,
      wheel: rt,
      wheelMode: "all",
      step: () => layoutRef.current.step,
      count: () => seqRef.current.length,
      ignoreWheel: (e) => !!(e.target as Element).closest?.("[data-wheel-native]"),
      onFrame(pos, moving) {
        draw(pos);
        const q = seqRef.current;
        const slug = projects[q[wrap(Math.round(pos), q.length)]].slug;
        if (slug !== lastSlug) { lastSlug = slug; setActiveSlug(slug); }
        if (!moving !== lastSettled) { lastSettled = !moving; setSettled(!moving); }
      },
    });
    scrub.current = sc;
    const ro = new ResizeObserver(() => { measure(); draw(sc.pos()); });
    ro.observe(ln);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      if ((e.target as Element)?.closest?.("input, textarea, select")) return;
      e.preventDefault();
      sc.nudge(e.key === "ArrowRight" ? 1 : -1);
    };
    addEventListener("keydown", onKey);
    return () => { sc.destroy(); ro.disconnect(); removeEventListener("keydown", onKey); scrub.current = null; };
  }, [draw, measure]);

  // a new layout or a track selection re-lays the edit: keep the current project under the playhead
  const keep = useRef(activeSlug);
  useEffect(() => { keep.current = activeSlug; }, [activeSlug]);
  useEffect(() => {
    seqRef.current = seq;
    measure();
    const k = seq.indexOf(projects.findIndex((p) => p.slug === keep.current));
    scrub.current?.set(Math.max(0, k));
  }, [seq, measure]);
  useEffect(() => { draw(scrub.current?.pos() ?? 0); }, [layout, draw]);

  useEffect(() => () => cursorLabel.set(null), []);

  const openActive = () => {
    const r = frame.current?.getBoundingClientRect();
    if (!r) return;
    cursorLabel.set(null);
    open({ src: active.still, href: projectHref(active.slug), rect: { left: r.left, top: r.top, width: r.width, height: r.height } });
  };
  const goToProject = (p: Project) => {
    const idx = projects.indexOf(p);
    if (solo && p.craft !== solo) { keep.current = p.slug; setSolo(null); return; }
    scrub.current?.goTo(seq.indexOf(idx));
  };
  const onClip = (slot: number) => {
    if (slot === activeSlot) openActive();
    else scrub.current?.goTo(slot);
  };
  const toggleGroup = (c: Craft) => setCollapsed((g) => (g.includes(c) ? g.filter((x) => x !== c) : [...g, c]));

  const { step, before, copies } = layout;
  const clipsFor = (craft: Craft) => {
    const out: { key: string; left: number; slot: number; p: Project }[] = [];
    for (let c = 0; c < copies; c++) {
      seq.forEach((pi, k) => {
        if (projects[pi].craft !== craft) return;
        out.push({ key: `${c}-${k}`, left: (c * n + k) * step, slot: k, p: projects[pi] });
      });
    }
    return out;
  };
  const audio = (offset: number) => {
    const out: { key: string; left: number; width: number }[] = [];
    for (let c = 0; c < copies; c++) audioClips(n, offset).forEach((a) => out.push({ key: `${c}-${a.at}`, left: (c * n + a.at) * step, width: a.len * step }));
    return out;
  };
  const real = (key: string) => key.startsWith(`${before}-`);

  return (
    <section ref={root} className={s.studio} aria-labelledby="studio-title">
      <h1 id="studio-title" className="sr-only">Studio: all work</h1>

      {/* modules: the crafts */}
      <div className={s.modules}>
        <span className={s.plate}>Catalogue <b>{projects.length} projects</b></span>
        <div className={s.moduleList} role="group" aria-label="Show a craft">
          {[null, ...CRAFTS].map((c) => (
            <button key={c ?? "all"} type="button" className={s.module} data-craft={c ?? undefined}
              aria-pressed={solo === c} onClick={() => setSolo(c)}>
              {c ?? "All"}
            </button>
          ))}
        </div>
      </div>

      <div className={s.main}>
        {/* left: navigator + project list */}
        <aside className={s.left} aria-label="Projects">
          <Panel title="Navigator" extra="Fit · Fill · 1:1">
            <div className={s.nav}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={active.still} alt="" />
              <i aria-hidden="true" />
            </div>
          </Panel>
          <Panel title="Projects" grow>
            <div className={s.list} data-wheel-native>
              {CRAFTS.map((c) => (
                <div key={c} className={s.group}>
                  <button type="button" className={s.groupHead} aria-expanded={!collapsed.includes(c)} onClick={() => toggleGroup(c)}>
                    <span className={s.tri} aria-hidden="true" /> <i data-craft={c} aria-hidden="true" />{c} <small>{COUNTS[c]}</small>
                  </button>
                  {!collapsed.includes(c) && (
                    <ul>
                      {projects.filter((p) => p.craft === c).map((p) => (
                        <li key={p.slug}>
                          <button type="button" className={s.item} aria-current={p.slug === activeSlug || undefined} onClick={() => goToProject(p)}>
                            {p.name} <small>{p.year}</small>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </Panel>
        </aside>

        {/* centre: the viewer */}
        <div className={s.viewer}>
          <div ref={frame} className={s.frame} data-cursor="View" role="button" tabIndex={0} aria-label={`Open ${active.name}`}
            onClick={openActive} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), openActive())}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={active.still} src={active.still} alt={active.alt} draggable={false} />
            {settled && active.preview && (
              <video key={active.preview} src={active.preview} poster={active.still} muted loop playsInline autoPlay preload="auto" />
            )}
            <div className={s.exif} aria-live="polite">
              <p className={s.exifName} key={active.slug}>{active.name}</p>
              <p>{active.client} &middot; {active.year}</p>
              <p className={s.exifSub}>{active.craft} &middot; 2.39 : 1 &middot; {String(activeSlot + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</p>
            </div>
          </div>
          <div className={s.phoneInfo}>
            <span className="tag" data-craft={active.craft}>{active.craft}</span>
            <span className={s.phoneMeta}>{active.client} &middot; {active.year}</span>
            <button className="btn btn--solid" type="button" onClick={openActive}>
              Open <span className="btn__dot" aria-hidden="true">&#8599;</span>
            </button>
          </div>
        </div>

        {/* right: histogram + facts */}
        <aside className={s.right} aria-label="Project details">
          <Panel title="Histogram">
            <Histogram src={active.still} />
            <div className={s.histMeta}><span>{active.craft}</span><span>{active.year}</span><span>{active.gallery.length} frames</span></div>
          </Panel>
          <Panel title="Basic" grow>
            <div className={s.basic}>
              <div className={s.row}>
                <span className={s.rowLabel}>Treatment</span>
                <span className={s.treat}>
                  {CRAFTS.map((c) => <span key={c} data-craft={c} data-on={c === active.craft || undefined}>{c === "Photography" ? "Photo" : c}</span>)}
                </span>
              </div>
              <div className={s.row}><span className={s.rowLabel}>Client</span><span className={s.rowValue}>{active.client}</span></div>
              <Slider label="Year" value={active.year} at={(active.year - YEARS[0]) / (YEARS[1] - YEARS[0])} />
              <Slider label="Frames" value={active.gallery.length} at={active.gallery.length / 12} />
              <Slider label="Edit" value={`${activeSlot + 1}/${n}`} at={n > 1 ? activeSlot / (n - 1) : 0} />
              <div className={s.panelBtns}>
                <button type="button" className={s.lrBtn} onClick={() => scrub.current?.nudge(-1)}>Previous</button>
                <button type="button" className={s.lrBtn} onClick={() => scrub.current?.nudge(1)}>Next</button>
              </div>
              <button className="btn btn--solid" type="button" onClick={openActive}>
                Open project <span className="btn__dot" aria-hidden="true">&#8599;</span>
              </button>
            </div>
          </Panel>
        </aside>
      </div>

      {/* the edit */}
      <div className={s.timeline} style={{ "--step": `${step}px` } as React.CSSProperties}>
        <div className={s.heads}>
          <div className={s.tc}><span ref={tcRef}>00:00:00:00</span></div>
          {TRACKS.map((t) => (
            <div key={t.id} className={s.head} data-craft={t.craft} data-off={solo && solo !== t.craft ? "" : undefined}>
              <b>{t.id}</b>
              <span className={s.headName}>{t.craft}<sup>{COUNTS[t.craft]}</sup></span>
              <button type="button" className={s.select} aria-pressed={solo === t.craft}
                aria-label={solo === t.craft ? "Show all tracks" : `Select ${t.craft}`}
                onClick={() => setSolo(solo === t.craft ? null : t.craft)}>
                {solo === t.craft ? "Show all" : "Select"}
              </button>
            </div>
          ))}
          <div className={`${s.head} ${s.aHead}`}><b>A1</b><span className={s.headName}>Reel mix</span></div>
          <div className={`${s.head} ${s.aHead} ${s.a2}`}><b>A2</b><span className={s.headName}>Ambience</span></div>
        </div>

        <div ref={lanes} className={s.lanes} data-cursor="Drag" role="group" aria-roledescription="timeline"
          aria-label="All work. Drag, scroll or use the arrow keys to move the edit.">
          <div ref={layer} className={s.layer}>
            <div className={s.ruler} style={{ width: copies * n * step }}>
              {Array.from({ length: copies * n }, (_, i) => (
                <span key={i} style={{ left: i * step }}>{timecode((i % n) * SECONDS_PER_CLIP).slice(3, 8)}</span>
              ))}
            </div>
            {TRACKS.map((t) => (
              <div key={t.id} className={s.lane} data-craft={t.craft}>
                {clipsFor(t.craft).map(({ key, left, slot, p }) => (
                  <button
                    key={key}
                    type="button"
                    className={s.clip}
                    style={{ left, width: step - 3, "--thumb": `url(${p.still})` } as React.CSSProperties}
                    data-on={slot === activeSlot || undefined}
                    data-cursor={slot === activeSlot ? "View" : "Drag"}
                    aria-hidden={real(key) ? undefined : true}
                    tabIndex={real(key) ? 0 : -1}
                    aria-label={real(key) ? `${p.name}, ${p.craft}, ${p.year}${slot === activeSlot ? ", open project" : ""}` : undefined}
                    onClick={() => onClip(slot)}
                  >
                    <span className={s.thumbs} aria-hidden="true" />
                    <span className={s.clipName}>{p.name}</span>
                  </button>
                ))}
              </div>
            ))}
            {[0, 2].map((off, a) => (
              <div key={off} className={`${s.lane} ${s.aLane} ${a ? s.a2 : ""}`} aria-hidden="true">
                {audio(off).map((c) => (
                  <span key={c.key} className={s.audio} style={{ left: c.left, width: c.width - 3, "--wave": WAVE } as React.CSSProperties}>
                    <span>{a ? "Ambience.wav" : "Reel mix.wav"}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
          <div className={s.playhead} aria-hidden="true"><span /></div>
        </div>
      </div>
    </section>
  );
}

function Panel({ title, extra, grow, children }: { title: string; extra?: string; grow?: boolean; children: React.ReactNode }) {
  return (
    <section className={s.panel} data-grow={grow || undefined}>
      <h2 className={s.panelHead}><span className={s.tri} aria-hidden="true" />{title}{extra && <small>{extra}</small>}</h2>
      <div className={s.panelBody}>{children}</div>
    </section>
  );
}

function Slider({ label, value, at }: { label: string; value: string | number; at: number }) {
  return (
    <div className={s.row}>
      <span className={s.rowLabel}>{label}</span>
      <span className={s.slider} aria-hidden="true"><i style={{ left: `${Math.min(1, Math.max(0, at)) * 100}%` }} /></span>
      <span className={s.rowValue}>{value}</span>
    </div>
  );
}

// RGB histogram of the still, drawn from a small copy of it
const histCache = new Map<string, number[][]>();
function Histogram({ src }: { src: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    let dead = false;
    const paint = (h: number[][]) => {
      const W = (cv.width = cv.clientWidth * 2), H = (cv.height = cv.clientHeight * 2);
      const g = cv.getContext("2d")!;
      g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter";
      const cols = ["rgba(255,90,90,0.62)", "rgba(61,220,122,0.62)", "rgba(59,91,253,0.72)"];
      const max = Math.max(...h.flat()) || 1;
      h.forEach((bins, c) => {
        g.fillStyle = cols[c];
        g.beginPath();
        g.moveTo(0, H);
        bins.forEach((v, i) => g.lineTo((i / (bins.length - 1)) * W, H - Math.pow(v / max, 0.7) * H * 0.94));
        g.lineTo(W, H);
        g.fill();
      });
    };
    const hit = histCache.get(src);
    if (hit) { paint(hit); return; }
    const img = new Image();
    img.src = src;
    img.onload = () => {
      if (dead) return;
      const c = document.createElement("canvas");
      c.width = 120; c.height = 50;
      const g = c.getContext("2d", { willReadFrequently: true })!;
      g.drawImage(img, 0, 0, 120, 50);
      const d = g.getImageData(0, 0, 120, 50).data;
      const h = [0, 1, 2].map(() => new Array(64).fill(0));
      for (let i = 0; i < d.length; i += 4) for (let ch = 0; ch < 3; ch++) h[ch][d[i + ch] >> 2]++;
      histCache.set(src, h);
      paint(h);
    };
    return () => { dead = true; };
  }, [src]);
  return <canvas ref={ref} className={s.hist} aria-hidden="true" />;
}
