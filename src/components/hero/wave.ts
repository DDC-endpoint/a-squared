// Hero-only canvas: the idle light wave (a scripted sweep of soft anamorphic streaks in the brand
// colours) and drifting film dust that brightens near the pointer. Drawn at half resolution;
// the streaks are soft enough that CSS upscaling reads as optical blur.

const COLS: [number, number, number][] = [[59, 91, 253], [127, 216, 201], [61, 220, 122]];
const LIFE = 1700, MAX = 260, SCALE = 0.5;

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function sprite(rgb: [number, number, number], core = false) {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  const [r, gg, b] = rgb;
  gr.addColorStop(0, core ? "rgba(255,250,240,1)" : `rgba(${r},${gg},${b},1)`);
  gr.addColorStop(core ? 0.25 : 0.35, `rgba(${r},${gg},${b},${core ? 0.5 : 0.42})`);
  gr.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 128, 128);
  return c;
}

type Stamp = { x: number; y: number; born: number; r: number; c: number; g: number };
type Mote = { x: number; y: number; s: number; v: number; ph: number; e: number };

export function createWave(canvas: HTMLCanvasElement, fine: boolean) {
  const ctx = canvas.getContext("2d")!;
  const spr = COLS.map((c) => sprite(c));
  const core = sprite([255, 236, 214], true);
  const stamps: Stamp[] = [];
  const dust: Mote[] = Array.from({ length: fine ? 70 : 40 }, () => ({
    x: Math.random(), y: Math.random(), s: Math.random() * 1.2 + 0.5, v: Math.random() * 0.25 + 0.08, ph: Math.random() * 6.28, e: 0,
  }));
  let W = 0, H = 0, px: number | null = null, py = 0, dist = 0, speed = 0;
  const ghost = { on: false, t0: 0, next: performance.now() + (fine ? 4200 : 2600) };

  const resize = () => {
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * SCALE); canvas.height = Math.round(H * SCALE);
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  };
  resize();

  function addStamps(x: number, y: number, now: number, gain: number) {
    if (px === null) { px = x; py = y; }
    const dx = x - px, dy = y - py, d = Math.hypot(dx, dy);
    speed += (d - speed) * 0.35;
    const n = Math.max(1, Math.floor(d / 14));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      dist += d / n;
      stamps.push({ x: px + dx * t, y: py + dy * t, born: now, r: 26 + Math.min(70, speed * 1.1), c: Math.floor(dist / 240) % 3, g: gain });
    }
    while (stamps.length > MAX) stamps.shift();
    px = x; py = y;
  }

  // idle sweep: desktop after 4 s without movement, touch as the ambient motion
  function runGhost(now: number, lastMove: number) {
    const idle = fine ? now - lastMove > 4000 : true;
    if (!ghost.on && idle && now > ghost.next) { ghost.on = true; ghost.t0 = now; px = null; }
    if (ghost.on && fine && now - lastMove < 50) { ghost.on = false; px = null; ghost.next = now + 4000; }
    if (!ghost.on) return;
    const t = (now - ghost.t0) / 2800;
    if (t >= 1) { ghost.on = false; px = null; ghost.next = now + (fine ? 6000 : 7000); return; }
    const k = easeInOut(t);
    addStamps(-W * 0.1 + W * 1.2 * k, H * 0.5 + Math.sin(k * Math.PI * 1.6) * H * 0.16, now, fine ? 0.8 : 0.55);
  }

  function frame(now: number, mx: number, my: number, lastMove: number) {
    runGhost(now, lastMove);
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    for (const p of dust) {
      p.y -= p.v * 0.0004; p.x += Math.sin(now * 0.0003 + p.ph) * 0.00012;
      if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
      const X = p.x * W, Y = p.y * H, d = Math.hypot(X - mx, Y - my);
      p.e += ((d < 180 ? 1 - d / 180 : 0) - p.e) * 0.08;
      ctx.fillStyle = `rgba(242,242,239,${(0.16 + p.e * 0.6).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(X, Y, p.s + p.e * 1.4, 0, 6.283); ctx.fill();
    }
    for (let i = stamps.length - 1; i >= 0; i--) {
      const s = stamps[i], age = (now - s.born) / LIFE;
      if (age >= 1) { stamps.splice(i, 1); continue; }
      const a = Math.pow(1 - age, 2) * 0.34 * s.g;
      const w = s.r * (4.6 + age * 2), h = s.r * (1.15 - age * 0.3);
      ctx.globalAlpha = a;
      ctx.drawImage(spr[s.c], s.x - w / 2, s.y - h / 2, w, h);
      ctx.globalAlpha = a * 0.45;
      ctx.drawImage(core, s.x - w * 0.18, s.y - h * 0.22, w * 0.36, h * 0.44);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  return { frame, resize };
}
