"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

// Card-to-page transition. A work card (a WebGL frame, the Studio monitor, a "next project" band)
// hands over its on-screen box and still. The still grows from that box to fill the screen, the
// router moves to the project page underneath (whose hero is the same still, full screen), and
// the overlay fades away once the new page is in place.

type Rect = { left: number; top: number; width: number; height: number };
type Open = { src: string; href: string; rect: Rect };
type Phase = "from" | "full" | "leave";

const GROW_MS = 750;

const Ctx = createContext<(o: Open) => void>(() => {});
export const useProjectTransition = () => useContext(Ctx);

export default function ProjectTransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [item, setItem] = useState<Open | null>(null);
  const [phase, setPhase] = useState<Phase>("from");
  const pushed = useRef<string | null>(null);

  const open = useCallback(
    (o: Open) => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        router.push(o.href);
        return;
      }
      router.prefetch(o.href);
      pushed.current = null;
      setPhase("from");
      setItem(o);
      window.__lenis?.stop();
      requestAnimationFrame(() => requestAnimationFrame(() => setPhase("full")));
      window.setTimeout(() => {
        pushed.current = o.href;
        router.push(o.href, { scroll: true });
      }, GROW_MS);
    },
    [router]
  );

  // the project page has arrived: reset scroll, hand control back, fade the overlay out
  useEffect(() => {
    if (!item || pushed.current !== pathname) return;
    window.__lenis?.scrollTo(0, { immediate: true, force: true });
    window.__lenis?.start();
    const t1 = window.setTimeout(() => setPhase("leave"), 120);
    const t2 = window.setTimeout(() => { setItem(null); pushed.current = null; }, 720);
    return () => { window.clearTimeout(t1); window.clearTimeout(t2); };
  }, [pathname, item]);

  const box =
    item && phase !== "from"
      ? { left: 0, top: 0, width: "100vw", height: "100vh", borderRadius: 0 }
      : item
        ? { left: item.rect.left, top: item.rect.top, width: item.rect.width, height: item.rect.height, borderRadius: 4 }
        : undefined;

  return (
    <Ctx.Provider value={open}>
      {children}
      {item && (
        <div className="pt" data-phase={phase} aria-hidden="true">
          <div className="pt__frame" style={box}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.src} alt="" />
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
