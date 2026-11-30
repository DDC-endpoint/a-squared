// Shared 35mm film language for the WebGL scenes (Home ribbon, Studio timeline).
// VERT bends every mesh on a slow travelling wave; uAmp scales it per scene and uFlat (0..1)
// flattens one mesh, e.g. a frame that is opening to full screen.

import * as THREE from "three";

export const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uAmp;
  uniform float uFlat;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    float k = (1.0 - uFlat) * uAmp;
    wp.z += sin(wp.x * 0.55 + uTime * 0.5) * 0.38 * k;
    wp.y += sin(wp.x * 0.32 + uTime * 0.35) * 0.14 * k;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const CARD_FRAG = /* glsl */ `
  uniform sampler2D uTex;
  uniform sampler2D uVid;
  uniform float uVidMix;
  uniform float uHover;
  uniform float uDim;
  varying vec2 vUv;
  void main() {
    vec2 uv = (vUv - 0.5) * (1.0 - 0.04 * uHover) + 0.5;
    vec3 col = texture2D(uTex, uv).rgb;
    col = mix(col, texture2D(uVid, uv).rgb, uVidMix);
    col *= (0.8 + 0.2 * uHover) * uDim;
    float v = smoothstep(0.85, 0.3, length(vUv - 0.5));
    col *= mix(0.72, 1.0, v);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export const STRIP_FRAG = /* glsl */ `
  uniform sampler2D uTex;
  uniform float uRepeat;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(uTex, vec2(vUv.x * uRepeat, vUv.y));
    if (c.a < 0.5) discard;
    gl_FragColor = c;
    #include <colorspace_fragment>
  }
`;

// One pitch of 35mm stock: dark base, rounded perforations top and bottom, faint edge print.
export function makeStripTexture(P: number, SH: number, CH: number) {
  const w = 1024, h = Math.round((w * SH) / P);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  g.fillStyle = "#0d0d0f";
  g.fillRect(0, 0, w, h);
  const band = ((SH - CH) / 2 / SH) * h;
  const holes = 6, hw = w / holes * 0.5, hh = band * 0.42;
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < holes; i++) {
    const x = (i + 0.25) * (w / holes);
    for (const y of [band / 2 - hh / 2, h - band / 2 - hh / 2]) {
      g.beginPath();
      g.roundRect(x, y, hw, hh, hh * 0.28);
      g.fill();
    }
  }
  g.globalCompositeOperation = "source-over";
  g.fillStyle = "rgba(242,242,239,0.28)";
  g.font = `500 ${Math.round(band * 0.16)}px sans-serif`;
  g.fillText("ASQUARED  2.39:1  24", w * 0.06, band * 0.94);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
