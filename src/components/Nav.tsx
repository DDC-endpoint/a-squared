"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/studio", label: "Studio" },
  { href: "/services", label: "Services" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function Nav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(path);
  // a route change closes the phone menu
  if (open && openedAt !== path) setOpen(false);

  useEffect(() => {
    if (!open) return;
    window.__lenis?.stop();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("keydown", onKey);
      window.__lenis?.start();
    };
  }, [open]);

  const current = (href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));

  return (
    <nav className="nav" aria-label="Main">
      <Link className="brand" href="/">
        asquared<sup>2</sup>
      </Link>
      <button
        type="button"
        className="menu__toggle"
        aria-expanded={open}
        aria-controls="menu"
        onClick={() => { setOpenedAt(path); setOpen((o) => !o); }}
      >
        {open ? "Close" : "Menu"} <i aria-hidden="true" />
      </button>
      <div id="menu" className="menu" data-open={open || undefined}>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="menu__link" aria-current={current(l.href) ? "page" : undefined}>
            {l.label}
          </Link>
        ))}
        <Link className="btn btn--solid menu__cta" href="/contact">
          Start a project <span className="btn__dot" aria-hidden="true">&#8599;</span>
        </Link>
      </div>
    </nav>
  );
}
