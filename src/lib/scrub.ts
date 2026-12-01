// Scrub controller for the endless strips (Home flatbed, Studio timeline).
// Position is kept in item units (1 = one frame or clip), so it survives resizes.
// - Drag (mouse, pen, horizontal touch swipe) moves the strip 1:1. On release the strip glides
//   to the frame nearest to where the throw would land, then holds there: a magnetic snap.
// - Wheel: "horizontal" mode takes only sideways trackpad swipes and shift + wheel, so vertical
//   wheel still scrolls the page; "all" mode takes every wheel direction (the locked Studio page).
//   Handled wheel events stop here, so Lenis never sees them.
// - The loop runs only while something moves and reports each frame through onFrame.

type Mode = "horizontal" | "all";

export type ScrubOptions = {
  drag: HTMLElement;
  wheel: HTMLElement;
  wheelMode: Mode;
  step: () => number; // px per item, as drawn now
  count: () => number; // items in one loop
  onFrame: (pos: number, moving: boolean) => void;
  start?: number;
  /** wheel events this returns true for keep their native behaviour (e.g. a scrolling list) */
  ignoreWheel?: (e: WheelEvent) => boolean;
};

export type Scrub = {
  goTo: (index: number) => void;
  nudge: (dir: number) => void;
  set: (pos: number) => void;
  pos: () => number;
  destroy: () => void;
};

const THROW_MS = 240; // how far a release projects the current velocity
const GLIDE = 0.0105; // per-ms approach rate when gliding to a snap point
const WHEEL_IDLE = 140;

export function createScrub(o: ScrubOptions): Scrub {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let pos = o.start ?? 0, target = pos;
  let raf = 0, last = 0, settledSent = true;
  let dragging = false, axis: "x" | "y" | null = null, sx = 0, sy = 0, startPos = 0, moved = 0, pointerId = -1;
  let vx = 0, lastX = 0, lastT = 0, suppressClick = false, wheelTimer = 0;

  const kick = () => {
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  };
  const tick = (now: number) => {
    const dt = Math.min(48, now - last);
    last = now;
    if (dragging) pos = target;
    else {
      const k = reduced ? 1 : 1 - Math.exp(-GLIDE * dt);
      pos += (target - pos) * k;
      if (Math.abs(target - pos) < 0.0005) pos = target;
    }
    const moving = dragging || wheelTimer !== 0 || pos !== target;
    if (moving || !settledSent) o.onFrame(pos, moving);
    settledSent = !moving;
    raf = moving ? requestAnimationFrame(tick) : 0;
  };

  // shortest way round the loop to an item
  const goTo = (index: number) => {
    const n = o.count();
    target = index + Math.round((target - index) / n) * n;
    settledSent = false;
    kick();
  };
  const nudge = (dir: number) => { target = Math.round(target) + dir; settledSent = false; kick(); };
  const set = (p: number) => { pos = target = p; settledSent = false; kick(); };

  // ---------- drag ----------
  const down = (e: PointerEvent) => {
    if (e.button !== 0 || dragging) return;
    pointerId = e.pointerId; sx = lastX = e.clientX; sy = e.clientY; lastT = performance.now();
    startPos = target = pos; moved = 0; vx = 0;
    axis = e.pointerType === "mouse" || e.pointerType === "pen" ? "x" : null; // touch decides on the first move
    dragging = axis === "x";
    if (dragging) kick();
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (axis === null && Math.hypot(dx, dy) > 8) {
      axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (axis === "x") { dragging = true; sx = e.clientX; kick(); }
    }
    if (!dragging) return;
    const now = performance.now(), ddt = Math.max(1, now - lastT);
    vx = vx * 0.6 + ((e.clientX - lastX) / ddt) * 0.4;
    lastX = e.clientX; lastT = now;
    moved = Math.max(moved, Math.abs(e.clientX - sx));
    target = startPos - (e.clientX - sx) / o.step();
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    pointerId = -1;
    if (!dragging) { axis = null; return; }
    dragging = false; axis = null;
    if (moved > 6) suppressClick = true;
    const fresh = performance.now() - lastT < 80 ? vx : 0;
    target = Math.round(target - (fresh * THROW_MS) / o.step());
    kick();
  };
  // a drag that ends over a frame must not also click it
  const click = (e: MouseEvent) => {
    if (!suppressClick) return;
    suppressClick = false;
    e.preventDefault();
    e.stopPropagation();
  };
  const stopNative = (e: Event) => e.preventDefault(); // images and links would start a native drag

  // ---------- wheel ----------
  const wheel = (e: WheelEvent) => {
    if (e.ctrlKey || o.ignoreWheel?.(e)) return; // pinch zoom, or a list that scrolls itself
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
    let d: number;
    if (o.wheelMode === "all") d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    else if (e.shiftKey) d = e.deltaY || e.deltaX;
    else if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) d = e.deltaX;
    else return; // vertical wheel: leave it to the page
    e.preventDefault();
    e.stopPropagation();
    target += (d * unit) / o.step();
    window.clearTimeout(wheelTimer);
    wheelTimer = window.setTimeout(() => { wheelTimer = 0; target = Math.round(target); kick(); }, WHEEL_IDLE);
    kick();
  };

  o.drag.addEventListener("pointerdown", down);
  addEventListener("pointermove", move, { passive: true });
  addEventListener("pointerup", up);
  addEventListener("pointercancel", up);
  o.drag.addEventListener("click", click, true);
  o.drag.addEventListener("dragstart", stopNative);
  o.wheel.addEventListener("wheel", wheel, { passive: false });
  o.onFrame(pos, false);

  return {
    goTo,
    nudge,
    set,
    pos: () => pos,
    destroy() {
      cancelAnimationFrame(raf);
      window.clearTimeout(wheelTimer);
      o.drag.removeEventListener("pointerdown", down);
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      o.drag.removeEventListener("click", click, true);
      o.drag.removeEventListener("dragstart", stopNative);
      o.wheel.removeEventListener("wheel", wheel);
    },
  };
}

/** a positive modulo: wrap(-1, 6) === 5 */
export const wrap = (v: number, n: number) => ((v % n) + n) % n;

export const timecode = (secs: number) => {
  const p = (n: number) => String(Math.floor(n)).padStart(2, "0");
  const t = Math.max(0, secs);
  return `00:${p(t / 60)}:${p(t % 60)}:${p((t % 1) * 24)}`;
};
