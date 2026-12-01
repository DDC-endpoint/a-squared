import Link from "next/link";
import s from "./PageBits.module.css";

// Shared pieces for the text pages (Services, About): a 2.39:1 hero frame with the page title
// inside it, a numbered section head, and a closing call to action.

export function PageHero({ eyebrow, title, lead, still, readout }: {
  eyebrow: string;
  title: React.ReactNode;
  lead: string;
  still: string;
  readout: string;
}) {
  return (
    <header className={s.hero}>
      <div className={s.frame}>
        <div className={s.media}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={still} alt="" />
          <div className={s.hud} aria-hidden="true">
            <span className={s.tl}><b />Rec</span>
            <span className={s.tr}>2.39 : 1</span>
            <span className={s.br}>{readout}</span>
          </div>
        </div>
        <div className={s.heroText}>
          <p className="eyebrow">{eyebrow}</p>
          <h1 className={s.title}>{title}</h1>
        </div>
      </div>
      <p className={s.lead}>{lead}</p>
    </header>
  );
}

export function SectionHead({ num, title, children }: { num: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className={s.sectionHead}>
      <span className={s.num}>{num}</span>
      <h2 className="section-title">{title}</h2>
      {children && <p className={s.sectionLead}>{children}</p>}
    </div>
  );
}

export function CtaBand({ title }: { title: React.ReactNode }) {
  return (
    <section className={s.cta} aria-label="Start a project">
      <p className={s.ctaTitle}>{title}</p>
      <div className={s.ctaActions}>
        <Link className="btn btn--solid" href="/contact">
          Start a project <span className="btn__dot" aria-hidden="true">&#8599;</span>
        </Link>
        <Link className="btn" href="/studio">
          See the work <span className="btn__dot" aria-hidden="true">&#8594;</span>
        </Link>
      </div>
    </section>
  );
}
