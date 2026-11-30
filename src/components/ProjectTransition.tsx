"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

// Card-to-screen transition. A work card (WebGL frame on Home, a row preview on Studio) hands over
// its on-screen box and still; the still grows from that box to fill the screen. Project pages
// are not built yet, so the transition lands on a holding screen that closes back down.

type Rect = { left: number; top: number; width: number; height: number };
type Open = { src: string; title: string; meta: string; rect: Rect };

const Ctx = createContext<(o: Open) => void>(() => {});
export const useProjectTransition = () => useContext(Ctx);

export default function ProjectTransitionProvider({ children }: { children: React.ReactNode }) {
  const [item, setItem] = useState<Open | null>(null);
  const [phase, setPhase] = useState<"from" | "full" | "closing">("from");
  const closeBtn = useRef<HTMLButtonElement>(null);

  const open = useCallback((o: Open) => {
    setPhase("from");
    setItem(o);
    window.__lenis?.stop();
    requestAnimationFrame(() => requestAnimationFrame(() => setPhase("full")));
  }, []);

  const close = useCallback(() => {
    setPhase("closing");
    window.setTimeout(() => {
      setItem(null);
      window.__lenis?.start();
    }, 650);
  }, []);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", onKey);
    const t = window.setTimeout(() => closeBtn.current?.focus(), 700);
    return () => {
      removeEventListener("keydown", onKey);
      window.clearTimeout(t);
    };
  }, [item, close]);

  const box =
    item && phase === "full"
      ? { left: 0, top: 0, width: "100vw", height: "100vh", borderRadius: 0 }
      : item
        ? { left: item.rect.left, top: item.rect.top, width: item.rect.width, height: item.rect.height, borderRadius: 4 }
        : undefined;

  return (
    <Ctx.Provider value={open}>
      {children}
      {item && (
        <div className="pt" data-phase={phase} role="dialog" aria-modal="true" aria-label={item.title}>
          <div className="pt__frame" style={box}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.src} alt="" />
          </div>
          <div className="pt__body">
            <p className="pt__meta">{item.meta}</p>
            <h2 className="pt__title">{item.title}</h2>
            <p className="pt__note">The full project page is next in the build.</p>
            <button ref={closeBtn} className="btn" type="button" onClick={close}>
              Back to work <span className="btn__dot" aria-hidden="true">&#8592;</span>
            </button>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
