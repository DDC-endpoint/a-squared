"use client";

import { useSyncExternalStore } from "react";

// 3D scenes mount only with WebGL and without reduced motion; otherwise each scene shows its
// DOM fallback. Server render and first paint always get the fallback (false).

let gl: boolean | null = null;
const hasWebGL = () => {
  if (gl === null) {
    try {
      const c = document.createElement("canvas");
      gl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      gl = false;
    }
  }
  return gl;
};

const subscribe = (cb: () => void) => {
  const m = matchMedia("(prefers-reduced-motion: reduce)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

export const use3D = () =>
  useSyncExternalStore(
    subscribe,
    () => hasWebGL() && !matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );

const subscribeWidth = (cb: () => void) => {
  const m = matchMedia("(max-width: 720px)");
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** true on phone-width screens */
export const useNarrow = () =>
  useSyncExternalStore(subscribeWidth, () => matchMedia("(max-width: 720px)").matches, () => false);
