"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/studio", label: "Studio" },
  { href: "/contact", label: "Contact" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Main">
      <Link className="brand" href="/">
        asquared<sup>2</sup>
      </Link>
      <div className="menu">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="menu__link" aria-current={path === l.href ? "page" : undefined}>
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
