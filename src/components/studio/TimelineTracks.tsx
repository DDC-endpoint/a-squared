"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import { CRAFTS, type Project } from "@/data/projects";
import { VERT, CARD_FRAG, STRIP_FRAG, makeStripTexture } from "@/lib/film";

// The Studio timeline: three 35mm tracks (V1 Film, V2 Photography, V3 Design) laid out like an
// edit, seen from a desk angle. Scroll moves the sequence under a fixed centre playhead; the clip
// under it lights up. Soloing a craft folds the other tracks away and re-spaces the clips.

export type Rect = { left: number; top: number; width: number; height: number };

type Props = {
  projects: Project[];          // every project, fixed order: one texture and mesh each
  slots: (number | null)[];     // per project: its slot in the current sequence, or null if hidden
  count: number;                // clips in the current sequence
  progress: React.RefObject<number>;
  running: boolean;
  narrow: boolean;
  tracks: number;               // how many tracks are showing (1 when soloed)
  onHover: (i: number | null) => void;
  onSelect: (i: number, rect: Rect) => void;
  onTracks: (ys: (number | null)[]) => void; // screen y of each track's centre in the canvas, or null if folded
};

const CW = 2.4;
const CH = CW / 2.39;
const GAP = 0.34;
const P = CW + GAP;
const SH = CH + 0.5;
const TRACK_GAP = SH + 0.42;
const RULER_PITCHES = 26;
const SECONDS_PER_CLIP = 4;

const RULER_FRAG = /* glsl */ `
  uniform sampler2D uTex;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(uTex, vUv);
    if (c.a < 0.02) discard;
    gl_FragColor = c;
    #include <colorspace_fragment>
  }
`;

// timecode ruler: a tick every quarter clip, a label every clip
function makeRuler() {
  const per = 256, w = per * RULER_PITCHES, h = 64;
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  g.strokeStyle = "rgba(242,242,239,0.35)";
  g.fillStyle = "rgba(242,242,239,0.55)";
  g.font = "500 18px sans-serif";
  g.lineWidth = 2;
  for (let i = 0; i < RULER_PITCHES; i++) {
    for (let q = 0; q < 4; q++) {
      const x = i * per + (q * per) / 4;
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x, q === 0 ? h - 26 : h - 12);
      g.stroke();
    }
    const s = (i - 3) * SECONDS_PER_CLIP;
    if (s >= 0) {
      const tc = `00:${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}:00`;
      g.fillText(tc, i * per + 6, 22);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// frames the visible tracks: wide enough for about 4 clips (2 on phones), tall enough for the
// stack; soloing one track moves the camera in, smoothly
function Rig({ narrow, tracks }: { narrow: boolean; tracks: number }) {
  const { camera, size } = useThree();
  const target = useRef(new THREE.Vector3(0, 2, 14));
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const wantW = (narrow ? 1.9 : tracks === 1 ? 3.4 : 4.4) * P;
    const wantH = Math.max(1, tracks) * TRACK_GAP + 1.1;
    const z = Math.max(wantW / (2 * t * aspect), wantH / (2 * t));
    const tilt = THREE.MathUtils.degToRad(12); // a desk angle: slightly above, looking down
    target.current.set(0, Math.sin(tilt) * z, Math.cos(tilt) * z);
    cam.updateProjectionMatrix();
  }, [camera, size, narrow, tracks]);
  const first = useRef(true);
  useFrame((_, dt) => {
    const k = first.current ? 1 : Math.min(1, dt * 4);
    first.current = false;
    camera.position.lerp(target.current, k);
    camera.lookAt(0, 0, 0);
  });
  return null;
}

function Tracks({ projects, slots, count, progress, onHover, onSelect, onTracks }: Omit<Props, "running" | "narrow" | "tracks">) {
  const { camera, gl, size } = useThree();
  const textures = useTexture(projects.map((p) => p.still));
  const root = useRef<THREE.Group>(null);
  const strips = useRef<(THREE.Group | null)[]>([]);
  const clipMeshes = useRef<(THREE.Mesh | null)[]>([]);
  const ruler = useRef<THREE.Mesh>(null);

  const shared = useMemo(() => ({ uTime: { value: 0 }, uAmp: { value: 0.35 } }), []);
  const stripTex = useMemo(() => makeStripTexture(P, SH, CH), []);
  const rulerTex = useMemo(() => makeRuler(), []);
  const stripW = 24 * P;

  const mats = useMemo(
    () =>
      textures.map((tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        return new THREE.ShaderMaterial({
          vertexShader: VERT,
          fragmentShader: CARD_FRAG,
          transparent: true,
          uniforms: {
            ...shared,
            uFlat: { value: 0 },
            uTex: { value: tex },
            uVid: { value: tex },
            uVidMix: { value: 0 },
            uHover: { value: 0 },
            uDim: { value: 1 },
          },
        });
      }),
    [textures, shared]
  );
  const stripMat = useMemo(
    () => new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: STRIP_FRAG,
      uniforms: { ...shared, uFlat: { value: 0 }, uTex: { value: stripTex }, uRepeat: { value: stripW / P } },
    }),
    [shared, stripTex, stripW]
  );
  const rulerMat = useMemo(
    () => new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: RULER_FRAG, transparent: true,
      uniforms: { ...shared, uFlat: { value: 0 }, uTex: { value: rulerTex } },
    }),
    [shared, rulerTex]
  );
  const cardGeo = useMemo(() => new THREE.PlaneGeometry(CW, CH, 32, 1), []);
  const stripGeo = useMemo(() => new THREE.PlaneGeometry(stripW, SH, 300, 1), [stripW]);
  const rulerGeo = useMemo(() => new THREE.PlaneGeometry(RULER_PITCHES * P, 0.32, 300, 1), []);

  useEffect(
    () => () => {
      [stripTex, rulerTex, cardGeo, stripGeo, rulerGeo, stripMat, rulerMat].forEach((o) => o.dispose());
      mats.forEach((m) => m.dispose());
    },
    [stripTex, rulerTex, cardGeo, stripGeo, rulerGeo, stripMat, rulerMat, mats]
  );

  // per-project animated state, kept outside React
  const anim = useRef(projects.map((_, i) => ({ x: (slots[i] ?? i) * P, show: slots[i] === null ? 0 : 1 })));
  const trackAnim = useRef(CRAFTS.map(() => ({ y: 0, show: 1 })));
  const offset = useRef(0);
  const hovered = useRef<number | null>(null);
  const lastYs = useRef<string>("");
  const lastSlots = useRef(slots);

  const craftIndex = useMemo(() => projects.map((p) => CRAFTS.indexOf(p.craft)), [projects]);

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    const film = ruler.current;
    if (!film) return;

    // selecting or clearing a track re-spaces the edit. Keep the clip under the playhead where
    // it is: shift the whole edit by its slot change so nothing jumps, then let the others close
    // in or open out around it. Clips that come back grow in place instead of sliding in.
    if (lastSlots.current !== slots) {
      const prevSlots = lastSlots.current;
      lastSlots.current = slots;
      const activeOld = Math.round(offset.current / P);
      const anchor = prevSlots.findIndex((sl) => sl === activeOld);
      // if the clip under the playhead leaves the edit, the page restarts at slot 0 (as the
      // Studio page scrolls there): rebase onto it the same way, so clips glide in, not the edit
      const newSlot = anchor === -1 ? 0 : slots[anchor] ?? 0;
      const shift = newSlot * P - offset.current;
      offset.current += shift;
      anim.current.forEach((a) => (a.x += shift));
      anim.current.forEach((a, i) => {
        if (prevSlots[i] === null && slots[i] !== null) a.x = (slots[i] as number) * P;
      });
    }
    const su = (film.material as THREE.ShaderMaterial).uniforms;
    su.uTime.value += d;

    const target = (progress.current ?? 0) * Math.max(0, count - 1) * P;
    const prev = offset.current;
    offset.current += (target - offset.current) * Math.min(1, d * 7);
    const vel = Math.abs(offset.current - prev) / Math.max(d, 1e-3);
    su.uAmp.value += (0.35 + Math.min(vel * 0.12, 0.9) - su.uAmp.value) * Math.min(1, d * 4);
    if (root.current) root.current.position.x = -offset.current;
    const active = Math.round(offset.current / P);

    // tracks: visible ones stack around the centre, folded ones collapse to zero height
    const visible = CRAFTS.map((_, t) => slots.some((s, i) => s !== null && craftIndex[i] === t));
    const order = CRAFTS.map((_, t) => t).filter((t) => visible[t]);
    const k = Math.min(1, d * 6);
    trackAnim.current.forEach((ta, t) => {
      const idx = order.indexOf(t);
      const ty = idx === -1 ? ta.y : ((order.length - 1) / 2 - idx) * TRACK_GAP;
      ta.y += (ty - ta.y) * k;
      ta.show += ((visible[t] ? 1 : 0) - ta.show) * k;
      const g = strips.current[t];
      if (g) { g.position.y = ta.y; g.scale.y = Math.max(0.001, ta.show); g.visible = ta.show > 0.01; }
    });
    const top = order.length ? trackAnim.current[order[0]].y : 0;
    // the ruler rides with the clips: label i marks the left edge of slot i - 3
    film.position.set(-3.5 * P + (RULER_PITCHES * P) / 2, top + SH / 2 + 0.36, 0);

    // clips ride their track and slide to their slot
    mats.forEach((m, i) => {
      const a = anim.current[i];
      const slot = slots[i];
      const ta = trackAnim.current[craftIndex[i]];
      if (slot !== null) a.x += (slot * P - a.x) * k;
      a.show += ((slot !== null ? 1 : 0) - a.show) * k;
      const mesh = clipMeshes.current[i];
      if (mesh) {
        mesh.position.set(a.x, ta.y, 0.01);
        mesh.scale.set(1, Math.max(0.001, a.show * ta.show), 1);
        mesh.visible = a.show > 0.01;
      }
      const u = m.uniforms;
      const on = slot !== null && (slot === active || hovered.current === i);
      u.uHover.value += ((on ? 1 : 0) - u.uHover.value) * Math.min(1, d * 8);
      u.uDim.value += ((on ? 1 : 0.5) - u.uDim.value) * Math.min(1, d * 6);
    });

    // tell the DOM where each track's centre lands, for the V1/V2/V3 labels
    const ys = trackAnim.current.map((ta) => {
      if (ta.show < 0.05) return null;
      const v = new THREE.Vector3(0, ta.y, 0).project(camera);
      return Math.round(((1 - v.y) / 2) * size.height);
    });
    const key = ys.join(",");
    if (key !== lastYs.current) { lastYs.current = key; onTracks(ys); }
  });

  const over = (i: number) => (e: ThreeEvent<PointerEvent>) => {
    if (slots[i] === null) return;
    e.stopPropagation();
    hovered.current = i;
    onHover(i);
  };
  const out = (i: number) => () => {
    if (hovered.current !== i) return;
    hovered.current = null;
    onHover(null);
  };
  const click = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    if (slots[i] === null || e.delta > 8) return;
    e.stopPropagation();
    const mesh = e.object as THREE.Mesh;
    const box = gl.domElement.getBoundingClientRect();
    const pts = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => {
      const v = new THREE.Vector3((sx * CW) / 2, (sy * CH) / 2, 0).applyMatrix4(mesh.matrixWorld).project(camera);
      return { x: box.left + ((v.x + 1) / 2) * box.width, y: box.top + ((1 - v.y) / 2) * box.height };
    });
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    const left = Math.min(...xs), top = Math.min(...ys);
    onSelect(i, { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top });
  };

  return (
    <>
      <group ref={root}>
        <mesh ref={ruler} geometry={rulerGeo} material={rulerMat} />
        {CRAFTS.map((c, t) => (
          <group key={c} ref={(g) => { strips.current[t] = g; }}>
            <mesh geometry={stripGeo} material={stripMat} position={[stripW / 2 - 4 * P, 0, -0.01]} />
          </group>
        ))}
        {projects.map((p, i) => (
          <mesh
            key={p.slug}
            ref={(m) => { clipMeshes.current[i] = m; }}
            geometry={cardGeo}
            material={mats[i]}
            onPointerOver={over(i)}
            onPointerOut={out(i)}
            onClick={click(i)}
          />
        ))}
      </group>
    </>
  );
}

export default function TimelineTracks(props: Props) {
  const { running, narrow, tracks, ...rest } = props;
  return (
    <Canvas
      frameloop={running ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ fov: 30, near: 0.1, far: 200, position: [0, 2, 14] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <Rig narrow={narrow} tracks={tracks} />
      <Suspense fallback={null}>
        <Tracks {...rest} />
      </Suspense>
    </Canvas>
  );
}
