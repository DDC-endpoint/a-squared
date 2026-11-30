"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { projectHref, type Project } from "@/data/projects";
import { useProjectTransition } from "@/components/ProjectTransition";
import { cursorLabel } from "@/lib/cursor";
import s from "./ProjectView.module.css";

// A project page in the film language: the hero is the same 2.39:1 still the transition grew to
// full screen (with the preview clip over it for films), then the facts, the full film where one
// is public, the frames as a contact sheet with a lightbox, and the next project as a band that
// opens with the same transition.

export default function ProjectView({ project: p, next }: { project: Project; next: Project }) {
  const open = useProjectTransition();
  const nextFrame = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<number | null>(null);

  const openNext = () => {
    const r = nextFrame.current?.getBoundingClientRect();
    if (!r) return;
    cursorLabel.set(null);
    open({ src: next.still, href: projectHref(next.slug), rect: { left: r.left, top: r.top, width: r.width, height: r.height } });
  };

  return (
    <article className={s.project}>
      <header className={s.hero}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.heroMedia} src={p.still} alt={p.alt} fetchPriority="high" />
        {p.preview && <video className={s.heroMedia} src={p.preview} poster={p.still} muted loop playsInline autoPlay preload="auto" />}
        <div className={s.heroShade} />
        <div className={s.hud} aria-hidden="true">
          <span className={s.tl}><b />Pgm</span>
          <span className={s.tr}>2.39 : 1</span>
        </div>
        <div className={s.heroText}>
          <nav className={s.crumb} aria-label="Breadcrumb">
            <Link href="/studio">Studio</Link> <span aria-hidden="true">/</span> {p.craft}
          </nav>
          <h1 className={s.title}>{p.name}</h1>
        </div>
      </header>

      <section className={s.facts} aria-label="Project facts">
        <dl>
          <div><dt>Client</dt><dd>{p.client}</dd></div>
          <div><dt>Craft</dt><dd>{p.craft}</dd></div>
          <div><dt>Year</dt><dd>{p.year}</dd></div>
          <div><dt>Frames</dt><dd>{p.gallery.length || "—"}</dd></div>
        </dl>
      </section>

      {p.film && <Film id={p.film} poster={p.still} name={p.name} />}

      {p.gallery.length > 0 && (
        <section className={s.frames} aria-labelledby="frames-title">
          <div className={s.sectionHead}>
            <h2 id="frames-title">Frames</h2>
            <span>{String(p.gallery.length).padStart(2, "0")} stills</span>
          </div>
          <ul className={s.sheet}>
            {p.gallery.map((g, i) => (
              <li key={g.src}>
                <button type="button" className={s.frame} data-cursor="View" onClick={() => setBox(i)} aria-label={`Open frame ${i + 1} of ${p.gallery.length}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={g.src} width={g.w} height={g.h} alt="" loading={i < 3 ? "eager" : "lazy"} />
                  <span className={s.frameNo}>A{String(i + 1).padStart(3, "0")}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className={s.next} aria-label="Next project">
        <span className={s.nextEyebrow}>Next project</span>
        <button type="button" className={s.nextLink} onClick={openNext} data-cursor="Next">
          <span className={s.nextName}>{next.name}</span>
          <span className={s.nextMeta}>{next.client} &middot; {next.craft} &middot; {next.year}</span>
          <div ref={nextFrame} className={s.nextFrame}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={next.still} alt="" loading="lazy" />
          </div>
        </button>
      </section>

      {box !== null && <Lightbox images={p.gallery.map((g) => g.src)} index={box} onIndex={setBox} onClose={() => setBox(null)} name={p.name} />}
    </article>
  );
}

// Click-to-load YouTube: no third-party script or cookies until the visitor asks for the film.
function Film({ id, poster, name }: { id: string; poster: string; name: string }) {
  const [on, setOn] = useState(false);
  return (
    <section className={s.film} aria-labelledby="film-title">
      <div className={s.sectionHead}>
        <h2 id="film-title">The film</h2>
        <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noreferrer">Open on YouTube &#8599;</a>
      </div>
      <div className={s.player}>
        {on ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1`}
            title={`${name}, full film`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <button type="button" className={s.poster} onClick={() => setOn(true)} data-cursor="Play" aria-label={`Play ${name}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={poster} alt="" loading="lazy" />
            <span className={s.play} aria-hidden="true">&#9654;</span>
          </button>
        )}
      </div>
    </section>
  );
}

function Lightbox({ images, index, onIndex, onClose, name }: { images: string[]; index: number; onIndex: (i: number) => void; onClose: () => void; name: string }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const step = useCallback((d: number) => onIndex((index + d + images.length) % images.length), [index, images.length, onIndex]);
  useEffect(() => {
    window.__lenis?.stop();
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    addEventListener("keydown", onKey);
    return () => { removeEventListener("keydown", onKey); window.__lenis?.start(); };
  }, [onClose, step]);
  return (
    <div className={s.box} role="dialog" aria-modal="true" aria-label={`${name}, frame ${index + 1} of ${images.length}`} onClick={onClose}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={images[index]} src={images[index]} alt="" onClick={(e) => e.stopPropagation()} />
      <div className={s.boxBar} onClick={(e) => e.stopPropagation()}>
        <span>A{String(index + 1).padStart(3, "0")} / {String(images.length).padStart(3, "0")}</span>
        <div>
          <button type="button" className="btn" onClick={() => step(-1)} aria-label="Previous frame">Prev <span className="btn__dot" aria-hidden="true">&#8592;</span></button>
          <button type="button" className="btn" onClick={() => step(1)} aria-label="Next frame">Next <span className="btn__dot" aria-hidden="true">&#8594;</span></button>
          <button ref={closeRef} type="button" className="btn btn--solid" onClick={onClose}>Close <span className="btn__dot" aria-hidden="true">&#10005;</span></button>
        </div>
      </div>
    </div>
  );
}
