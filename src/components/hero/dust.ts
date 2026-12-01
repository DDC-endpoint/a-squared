// Hero-only canvas: drifting film dust that brightens near the pointer. Drawn at half
// resolution; the motes are soft enough that CSS upscaling reads as optical blur.

const SCALE = 0.5;

type Mote = { x: number; y: number; s: number; v: number; ph: number; e: number };

export function createDust(canvas: HTMLCanvasElement, fine: boolean) {
  const ctx = canvas.getContext("2d")!;
  const dust: Mote[] = Array.from({ length: fine ? 70 : 40 }, () => ({
    x: Math.random(), y: Math.random(), s: Math.random() * 1.2 + 0.5, v: Math.random() * 0.25 + 0.08, ph: Math.random() * 6.28, e: 0,
  }));
  let W = 0, H = 0;

  const resize = () => {
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * SCALE); canvas.height = Math.round(H * SCALE);
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  };
  resize();

  function frame(now: number, mx: number, my: number) {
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
    ctx.globalCompositeOperation = "source-over";
  }

  return { frame, resize };
}
