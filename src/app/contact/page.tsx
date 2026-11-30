import type { Metadata } from "next";
import Footer from "@/components/Footer";
import CopyEmail from "./CopyEmail";
import s from "./contact.module.css";

export const metadata: Metadata = {
  title: "Contact",
  description: "Start a film, campaign or post project with asquared.",
};

const EMAIL = "asquared.ashen@gmail.com";
const SOCIALS = [
  { label: "Instagram", href: "https://instagram.com/" },
  { label: "Vimeo", href: "https://vimeo.com/" },
  { label: "Behance", href: "https://behance.net/" },
]; // CLIENT SLOT: the studio's own profile links

export default function ContactPage() {
  return (
    <>
      <main id="main" className={s.contact}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={s.bg} src="/work/places/01.webp" alt="" aria-hidden="true" />
        <div className={s.inner}>
          <p className={s.eyebrow}>Contact</p>
          <h1 className={s.title}>
            Roll <em>camera</em> with us.
          </h1>
          <p className={s.lead}>Tell us what you are making: a brand film, a campaign shoot, or a finish on footage you already have.</p>

          <div className={s.mail}>
            <a className={s.email} href={`mailto:${EMAIL}`} data-cursor="Write">{EMAIL}</a>
            <CopyEmail email={EMAIL} />
          </div>

          <ul className={s.socials}>
            {SOCIALS.map((x) => (
              <li key={x.label}>
                <a href={x.href} target="_blank" rel="noreferrer">
                  {x.label} <span aria-hidden="true">&#8599;</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </main>
      <Footer />
    </>
  );
}
