"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";
import type { Project } from "@/data/projects";
import { VERT, CARD_FRAG, STRIP_FRAG, makeStripTexture } from "@/lib/film";

// The Selected Work film ribbon: project stills as frames on a 35mm strip that waves in depth.
// Scroll winds the strip sideways and the wave deepens with scroll speed. Hover lifts a frame and
// plays its preview; click flattens it and hands its on-screen box to the page transition.

export type Rect = { left: number; top: number; width: number; height: number };

type Props = {
  items: Project[];
  progress: React.RefObject<number>;
  running: boolean;
  onHover: (i: number | null) => void;
  onSelect: (i: number, rect: Rect) => void;
};

const CW = 3.2;              // card width (world units)
const CH = CW / 2.39;        // 2.39:1 frames
const GAP = 0.42;
const P = CW + GAP;          // pitch: one frame plus its gap
const SH = CH + 0.66;        // strip height: the frame plus both sprocket bands

function Rig({ count }: { count: number }) {
  const { camera, size } = useThree();
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / size.height;
    const visible = (aspect > 1 ? 2.2 : 1.2) * P;
    const z = visible / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * aspect);
    cam.position.set(0, 0.3, z);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
  }, [camera, size, count]);
  return null;
}

function Ribbon({ items, progress, onHover, onSelect }: Omit<Props, "running">) {
  const group = useRef<THREE.Group>(null);
  const { camera, gl } = useThree();
  const textures = useTexture(items.map((p) => p.still));
  const n = items.length;

  const shared = useMemo(() => ({ uTime: { value: 0 }, uAmp: { value: 1 } }), []);
  const strip = useMemo(() => makeStripTexture(P, SH, CH), []);
  const stripWidth = (n + 6) * P;

  // one shared video element; each frame with a preview clip swaps its source in on hover
  const video = useMemo(() => {
    const v = document.createElement("video");
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto";
    return v;
  }, []);
  const vidTex = useMemo(() => {
    const t = new THREE.VideoTexture(video);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [video]);

  const cards = useMemo(
    () =>
      textures.map((tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        return new THREE.ShaderMaterial({
          vertexShader: VERT,
          fragmentShader: CARD_FRAG,
          uniforms: {
            ...shared,
            uFlat: { value: 0 },
            uTex: { value: tex },
            uVid: { value: vidTex },
            uVidMix: { value: 0 },
            uHover: { value: 0 },
            uDim: { value: 1 },
          },
        });
      }),
    [textures, shared, vidTex]
  );
  const stripMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: STRIP_FRAG,
        uniforms: { ...shared, uFlat: { value: 0 }, uTex: { value: strip }, uRepeat: { value: stripWidth / P } },
      }),
    [shared, strip, stripWidth]
  );
  const cardGeo = useMemo(() => new THREE.PlaneGeometry(CW, CH, 48, 1), []);
  const stripGeo = useMemo(() => new THREE.PlaneGeometry(stripWidth, SH, 360, 1), [stripWidth]);

  useEffect(
    () => () => {
      video.pause();
      video.removeAttribute("src");
      vidTex.dispose(); strip.dispose(); cardGeo.dispose(); stripGeo.dispose(); stripMat.dispose();
      cards.forEach((m) => m.dispose());
    },
    [video, vidTex, strip, cardGeo, stripGeo, stripMat, cards]
  );

  const hovered = useRef<number | null>(null);
  const selected = useRef<number | null>(null);
  const offset = useRef(0);
  const stripMesh = useRef<THREE.Mesh>(null);

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    // uTime and uAmp are the same uniform objects on every material, so writing them through the
    // strip's material moves the whole ribbon (three.js uniforms are mutable by design)
    const film = stripMesh.current;
    if (!film) return;
    const su = (film.material as THREE.ShaderMaterial).uniforms;
    su.uTime.value += d;
    const target = (progress.current ?? 0) * (n - 1) * P;
    const prev = offset.current;
    offset.current += (target - offset.current) * Math.min(1, d * 6);
    const vel = Math.abs(offset.current - prev) / Math.max(d, 1e-3);
    su.uAmp.value += (1 + Math.min(vel * 0.25, 1.4) - su.uAmp.value) * Math.min(1, d * 4);
    if (group.current) group.current.position.x = -offset.current;

    const h = hovered.current;
    const playing = h !== null && !!items[h].preview && video.readyState > 2;
    cards.forEach((m, i) => {
      const u = m.uniforms;
      const isHover = hovered.current === i;
      const isSel = selected.current === i;
      const k = Math.min(1, d * 7);
      u.uHover.value += ((isHover ? 1 : 0) - u.uHover.value) * k;
      u.uVidMix.value += ((isHover && playing ? 1 : 0) - u.uVidMix.value) * k;
      u.uDim.value += ((hovered.current !== null && !isHover ? 0.55 : 1) - u.uDim.value) * k;
      u.uFlat.value += ((isSel ? 1 : 0) - u.uFlat.value) * Math.min(1, d * 10);
    });
  });

  const over = (i: number) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    hovered.current = i;
    const src = items[i].preview;
    if (src) {
      if (video.getAttribute("src") !== src) video.src = src;
      video.play().catch(() => {});
    }
    onHover(i);
  };
  const out = (i: number) => () => {
    if (hovered.current !== i) return;
    hovered.current = null;
    video.pause();
    onHover(null);
  };
  const click = (i: number) => (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 8) return; // a drag or scroll, not a tap
    selected.current = i;
    const mesh = e.object as THREE.Mesh;
    const box = gl.domElement.getBoundingClientRect();
    const pts = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sy]) => {
      const v = new THREE.Vector3((sx * CW) / 2, (sy * CH) / 2, 0).applyMatrix4(mesh.matrixWorld).project(camera);
      return { x: box.left + ((v.x + 1) / 2) * box.width, y: box.top + ((1 - v.y) / 2) * box.height };
    });
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
    const left = Math.min(...xs), top = Math.min(...ys);
    onSelect(i, { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top });
    window.setTimeout(() => (selected.current = null), 900);
  };

  return (
    <group ref={group}>
      <mesh ref={stripMesh} geometry={stripGeo} material={stripMat} position={[((n - 1) * P) / 2, 0, -0.01]} />
      {cards.map((m, i) => (
        <mesh
          key={items[i].slug}
          geometry={cardGeo}
          material={m}
          position={[i * P, 0, 0]}
          onPointerOver={over(i)}
          onPointerOut={out(i)}
          onClick={click(i)}
        />
      ))}
    </group>
  );
}

export default function FilmRibbon(props: Props) {
  const { running, ...rest } = props;
  return (
    <Canvas
      frameloop={running ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ fov: 30, near: 0.1, far: 100, position: [0, 0.3, 12] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
    >
      <Rig count={props.items.length} />
      <Suspense fallback={null}>
        <Ribbon {...rest} />
      </Suspense>
    </Canvas>
  );
}
