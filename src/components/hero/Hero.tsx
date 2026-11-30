"use client";

import { useEffect, useRef } from "react";
import { cursorLabel } from "@/lib/cursor";
import { projects } from "@/data/projects";
import { createWave } from "./wave";
import s from "./Hero.module.css";

// Hero: focus-pull headline, a 2.39:1 reel frame that opens from a slit, then grows to full
// screen as the page scrolls while the two lines part like letterbox bars. The reel then holds
// for the rest of the pin with its title, a sound toggle and a full-reel control.

const EXPAND = 0.62; // share of the pin spent opening the frame; the rest holds the reel
const REEL = "/video/showreel.mp4"; // CLIENT SLOT: the real reel (H.264 1080p + AV1, or a stream URL)
const POSTER = "/video/showreel-poster.webp";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");

export default function Hero() {
  const root = useRef<HTMLElement>(null);
  const reel = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const vf = useRef<HTMLDivElement>(null);
  const lineA = useRef<HTMLHeadingElement>(null);
  const lineB = useRef<HTMLParagraphElement>(null);
  const cue = useRef<HTMLDivElement>(null);
  const reelUi = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const tc = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sound = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const hero = root.current!, stage = hero.firstElementChild as HTMLElement, rv = reel.current!, sl = slot.current!, f = vf.current!;
    const a = lineA.current!, b = lineB.current!, c = cue.current!, ui = reelUi.current!, v = video.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = matchMedia("(pointer: fine)").matches;

    let slotBox = { x: 0, y: 0, w: 0, h: 0 }, uiBox = { edge: 24, bottom: 40, h: 120 };
    const measure = () => {
      const r = sl.getBoundingClientRect(), st = stage.getBoundingClientRect();
      slotBox = { x: r.left - st.left, y: r.top - st.top, w: r.width, h: r.height };
    };
    const measureUi = () => {
      const cs = getComputedStyle(ui);
      uiBox = { edge: parseFloat(cs.left) || 24, bottom: parseFloat(cs.bottom) || 40, h: ui.offsetHeight };
    };

    // intro: focus pull, then the gate opens
    let gate = reduced ? 1 : 0, gateStart = 0, started = false;
    const start = () => {
      if (started) return;
      started = true;
      measure(); measureUi();
      hero.setAttribute("data-ready", "");
      gateStart = performance.now() + 550;
    };
    document.fonts.ready.then(() => requestAnimationFrame(start));
    const fallback = window.setTimeout(start, 1200);

    const wave = reduced || !canvas.current ? null : createWave(canvas.current, fine);
    const onResize = () => { measure(); measureUi(); wave?.resize(); };
    addEventListener("resize", onResize);

    let mx = -9999, my = -9999, lastMove = 0, overReel = false;
    const clip = { x: 0, y: 0, w: 0, h: 0 };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      // the stage is sticky at the top, so viewport coordinates are stage coordinates while it shows
      mx = e.clientX; my = e.clientY; lastMove = performance.now();
    };
    if (fine) addEventListener("pointermove", onMove, { passive: true });

    // dev-only review hook: /?at=0.85 freezes the pin at that point
    const atParam = process.env.NODE_ENV === "development" ? new URLSearchParams(location.search).get("at") : null;
    const pinAt = atParam !== null && !isNaN(parseFloat(atParam)) ? clamp(parseFloat(atParam)) : null;
    let prog = 0, raf = 0, visible = true;
    const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting));
    io.observe(hero);

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible) {
        if (overReel) { overReel = false; cursorLabel.set(null); }
        return;
      }
      if (!reduced && gateStart && gate < 1) gate = clamp((now - gateStart) / 1100);
      measure(); // the slot moves while the focus-pull tracking settles
      const hr = hero.getBoundingClientRect();
      const target = pinAt ?? clamp(-hr.top / (hr.height - innerHeight));
      prog += (target - prog) * (reduced ? 1 : 0.14);
      const e = easeInOut(clamp(prog / EXPAND));
      // the stage's own box, not the window: on Windows the scrollbar takes 15px off innerWidth
      const vw = stage.clientWidth, vh = stage.clientHeight, g = ease(gate);

      const sh = slotBox.h * g, sy = slotBox.y + (slotBox.h - sh) / 2;
      const x = slotBox.x * (1 - e), y = sy * (1 - e);
      const w = slotBox.w + (vw - slotBox.w) * e, h = sh + (vh - sh) * e;
      rv.style.clipPath = `inset(${y}px ${vw - x - w}px ${vh - y - h}px ${x}px round ${4 * (1 - e)}px)`;
      rv.style.setProperty("--vs", (1.12 - 0.12 * e).toFixed(4));
      Object.assign(clip, { x, y, w, h });

      f.style.transform = `translate(${x}px,${y}px)`;
      f.style.width = `${w}px`; f.style.height = `${h}px`;
      f.style.setProperty("--vf-o", (1 - clamp(e * 2.2)).toFixed(3));
      f.style.setProperty("--hx", `${(12 + e * (uiBox.edge - 12)).toFixed(1)}px`);
      f.style.setProperty("--ht", `${(10 + e * 78).toFixed(1)}px`);
      // bottom readouts rise to sit just above the reel title, measured where it actually is,
      // so they never collide with it on short screens
      const uiTop = ui.getBoundingClientRect().top - stage.getBoundingClientRect().top - (ui.hasAttribute("data-on") ? 0 : 16);
      const clearUi = Math.max(10, vh - uiTop + 16);
      f.style.setProperty("--hb", `${(10 + e * (clearUi - 10)).toFixed(1)}px`);

      const part = e * vh * 0.55;
      a.style.transform = `translateY(${-part}px)`;
      b.style.transform = `translateY(${part}px)`;
      a.style.opacity = b.style.opacity = (1 - clamp(e * 1.6)).toFixed(3);
      c.style.setProperty("--cue-o", (1 - clamp(e * 3)).toFixed(3));
      ui.toggleAttribute("data-on", prog > EXPAND + 0.02 && prog < 0.995);

      if (v.readyState > 1 && tc.current) {
        const t = v.currentTime;
        tc.current.textContent = `00:${pad(t / 60)}:${pad(t % 60)}:${pad((t % 1) * 24)}`;
      }

      // reticle shows PLAY over the visible reel, unless a control sits under the pointer
      const inReel = fine && gate > 0.9 && mx >= x && mx <= x + w && my >= y && my <= y + h;
      if (inReel !== overReel) { overReel = inReel; cursorLabel.set(inReel ? "Play" : null); }

      wave?.frame(now, mx, my, lastMove);
    };
    raf = requestAnimationFrame(loop);
    v.play().catch(() => {});

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(fallback);
      io.disconnect();
      removeEventListener("resize", onResize);
      removeEventListener("pointermove", onMove);
      if (overReel) cursorLabel.set(null);
    };
  }, []);

  const playFull = () => {
    const v = video.current;
    if (!v) return;
    v.muted = false; v.controls = true; v.currentTime = 0; v.play();
    const fs = v.requestFullscreen?.bind(v);
    if (fs) fs().catch(() => {});
    const off = () => { if (!document.fullscreenElement) { v.controls = false; document.removeEventListener("fullscreenchange", off); } };
    document.addEventListener("fullscreenchange", off);
  };


  const toggleSound = () => {
    const v = video.current, btn = sound.current;
    if (!v || !btn) return;
    v.muted = !v.muted;
    btn.setAttribute("aria-pressed", String(!v.muted));
    btn.firstChild!.textContent = v.muted ? "Sound on " : "Sound off ";
  };

  const onStageClick = (e: React.MouseEvent) => {
    if ((e.target as Element).closest("a, button")) return;
    if (cursorLabel.get() === "Play") playFull();
  };

  const BELT = ["on-the-ground", "waves", "portraits", "places", "district-council", "tantalize"];
  const belt = BELT.map((slug) => projects.find((p) => p.slug === slug)!).filter(Boolean);

  return (
    <section ref={root} className={s.hero} aria-label="Showreel">
      <div className={s.stage} onClick={onStageClick}>
        <div className={s.ground} aria-hidden="true">
          <div className={s.belt}>
            {[...belt, ...belt].map((p, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={i} src={p.still} alt="" />
            ))}
          </div>
        </div>

        <div ref={reel} className={s.reel}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={s.poster} src={POSTER} alt="" />
          <video ref={video} src={REEL} poster={POSTER} muted loop playsInline autoPlay preload="auto" />
        </div>

        <div ref={vf} className={s.vf} aria-hidden="true">
          <i /><i /><i /><i />
          <div className={`${s.hud} ${s.tl}`}><b />Rec</div>
          <div className={`${s.hud} ${s.tr}`}>2.39 : 1</div>
          <div ref={tc} className={`${s.hud} ${s.bl}`}>00:00:00:00</div>
          <div className={`${s.hud} ${s.br}`}>A-cam &middot; 24 fps</div>
        </div>

        <div className={s.compose}>
          <h1 ref={lineA} className={s.line}>
            <span className={s.word}>We</span> <span className={s.word}>make</span> <span className={s.word}>brands</span>
            <span className="sr-only"> cinematic.</span>
          </h1>
          <div ref={slot} className={s.slot} />
          <p ref={lineB} className={`${s.line} ${s.lineB}`} aria-hidden="true">
            <span className={s.word}><em>cinematic.</em></span>
          </p>
        </div>

        <canvas ref={canvas} className={s.wave} aria-hidden="true" />

        <div ref={cue} className={s.cue}><span aria-hidden="true" />Scroll to roll</div>

        <div ref={reelUi} className={s.reelUi}>
          <h2><small>Showreel 2026</small>Work in motion</h2>
          <div className={s.actions}>
            <button ref={sound} className="btn" type="button" aria-pressed="false" onClick={toggleSound}>
              Sound on <span className="btn__dot" aria-hidden="true">&#9834;</span>
            </button>
            <button className="btn btn--solid" type="button" onClick={playFull}>
              Watch the full reel <span className="btn__dot" aria-hidden="true">&#9654;</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
