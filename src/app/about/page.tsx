import type { Metadata } from "next";
import Footer from "@/components/Footer";
import { CtaBand, PageHero, SectionHead } from "@/components/page/PageBits";
import s from "./about.module.css";

export const metadata: Metadata = {
  title: "About",
  description: "The story, the brand and the crew behind asquared.",
};

// PLACEHOLDER copy and team. The client supplies the real story, brand notes, names, roles and
// portraits (2.39:1 frames, like every image on the site). See HANDOFF.md.

const PRINCIPLES = [
  { title: "Frame first", text: "Every shot, still and layout starts from the frame: what it holds, what it leaves out." },
  { title: "Light is the colour", text: "A near-black page and a careful grade, so colour only arrives where the light does." },
  { title: "Finish everything", text: "The cut, the stills and the key art leave together, graded to match." },
];

const TEAM = [
  { name: "Ashen Attanayake", role: "Founder" },
  { name: "Name TBC", role: "Role TBC" },
  { name: "Name TBC", role: "Role TBC" },
  { name: "Name TBC", role: "Role TBC" },
];

export default function AboutPage() {
  return (
    <>
      <main id="main">
        <PageHero
          eyebrow="About"
          title={<>Behind <em>the frame.</em></>}
          lead="asquared is a film, photography and design studio. Placeholder introduction: one or two lines on who the studio is for and how it works."
          still="/work/places/still.webp"
          readout="Story · Brand · Team"
        />

        <section className={s.block} aria-labelledby="story">
          <SectionHead num="01" title={<span id="story">Story</span>} />
          <div className={s.story}>
            <p className={s.big}>Placeholder: how asquared started, in two or three sentences. Where it began, the first camera, the first client.</p>
            <div className={s.cols}>
              <p>Placeholder paragraph on how the studio grew: from events and portraits to brand films, campaigns and key art for the same clients.</p>
              <p>Placeholder paragraph on where the studio is now and the kind of work it wants more of.</p>
            </div>
            <figure className={s.still}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/work/on-the-ground/still.webp" alt="" loading="lazy" />
            </figure>
          </div>
        </section>

        <section className={s.block} aria-labelledby="brand">
          <SectionHead num="02" title={<span id="brand">Brand</span>}>
            Placeholder: what the name means and what the studio stands for.
          </SectionHead>
          <ol className={s.principles}>
            {PRINCIPLES.map((p, i) => (
              <li key={p.title}>
                <span className={s.pNum}>{String(i + 1).padStart(2, "0")}</span>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className={s.block} aria-labelledby="team">
          <SectionHead num="03" title={<span id="team">Team</span>}>
            The crew behind the camera. Portraits and names to come.
          </SectionHead>
          <ul className={s.team}>
            {TEAM.map((m, i) => (
              <li key={i} className={s.member}>
                <div className={s.portrait} aria-hidden="true">
                  <i /><i /><i /><i />
                  <span className={s.cross} />
                  <span className={s.pTl}><b />Cam {String.fromCharCode(65 + i)}</span>
                  <span className={s.pBr}>Portrait TBC</span>
                </div>
                <h3 className={s.name}>{m.name}</h3>
                <p className={s.role}>{m.role}</p>
              </li>
            ))}
          </ul>
        </section>

        <CtaBand title={<>Work with <em>the crew.</em></>} />
      </main>
      <Footer />
    </>
  );
}
