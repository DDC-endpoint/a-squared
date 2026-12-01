import type { Metadata } from "next";
import Footer from "@/components/Footer";
import { CtaBand, PageHero, SectionHead } from "@/components/page/PageBits";
import { PHASES } from "@/data/services";
import s from "./services.module.css";

export const metadata: Metadata = {
  title: "Services",
  description: "Pre-production, production and post: films, photography and design by asquared.",
};

// DRAFT copy: confirm wording and the service list (src/data/services.ts) with the client.
export default function ServicesPage() {
  return (
    <>
      <main id="main">
        <PageHero
          eyebrow="What we do"
          title={<>Services</>}
          lead="From the first idea to the final grade. asquared plans, shoots and finishes brand films, photography and design, in house and with one crew."
          still="/work/district-council/still.webp"
          readout={`${PHASES.length} phases · 3 crafts`}
        />

        <section className={s.intro} aria-label="Approach">
          <blockquote className={s.quote}>&ldquo;What does your brand look like <em>when it moves?</em>&rdquo;</blockquote>
          <div className={s.introText}>
            <p>Every project starts with that question. We answer it with a treatment, a plan and a crew sized to the job, whether that is a one-day portrait shoot or a campaign film with key art to match.</p>
            <p>Because film, photography and design sit under one roof, the stills, the cut and the poster come from the same idea and the same grade.</p>
          </div>
        </section>

        {PHASES.map((ph, i) => (
          <section key={ph.name} className={s.phase} aria-labelledby={`phase-${i}`}>
            <div className={s.phaseHead}>
              <SectionHead num={String(i + 1).padStart(2, "0")} title={<span id={`phase-${i}`}>{ph.name}</span>}>
                {ph.tagline}
              </SectionHead>
            </div>
            <div className={s.track}>
              <div className={s.belt} data-reverse={i % 2 === 1 || undefined}>
                {[0, 1].map((copy) => (
                  <ul key={copy} className={s.row} aria-hidden={copy === 1 || undefined}>
                    {ph.services.map((sv) => (
                      <li key={sv.name} className={s.service}>
                        <span className={s.serviceName}>{sv.name}</span>
                        <span className={s.serviceTags}>
                          {sv.crafts.map((c) => <span key={c} className="tag" data-craft={c}>{c}</span>)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
            </div>
          </section>
        ))}

        <CtaBand title={<>Have a brief? <em>Roll with us.</em></>} />
      </main>
      <Footer />
    </>
  );
}
