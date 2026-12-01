import Link from "next/link";
import { OFFER } from "@/data/services";
import s from "./Offer.module.css";

export default function Offer() {
  return (
    <section className={s.offer} aria-labelledby="offer-title">
      <div className={s.head}>
        <p className="eyebrow">What we offer</p>
        <h2 id="offer-title" className="section-title">Three crafts, <em>one crew.</em></h2>
        <p className={s.lead}>Film, photography and design under one roof, so the campaign looks like one piece of work.</p>
      </div>

      <ol className={s.list}>
        {OFFER.map((o, i) => (
          <li key={o.craft} className={s.item} data-craft={o.craft}>
            <div className={s.frame}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={o.still} alt="" loading="lazy" />
              <span className={s.num}>{String(i + 1).padStart(2, "0")}</span>
            </div>
            <h3 className={s.craft}><i aria-hidden="true" />{o.craft}</h3>
            <p className={s.line}>{o.line}</p>
            <ul className={s.services}>
              {o.services.map((x) => <li key={x}>{x}</li>)}
            </ul>
          </li>
        ))}
      </ol>

      <div className={s.cta}>
        <Link className="btn btn--solid" href="/services">
          All services <span className="btn__dot" aria-hidden="true">&#8594;</span>
        </Link>
        <Link className="btn" href="/contact">
          Start a project <span className="btn__dot" aria-hidden="true">&#8599;</span>
        </Link>
      </div>
    </section>
  );
}
