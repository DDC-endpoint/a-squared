import s from "./Brands.module.css";

// Brands worked with. CLIENT SLOT: these are typeset placeholders. Replace each with the brand's
// SVG logo (monochrome, ink colour) once the client confirms which brands can be shown.
const BRANDS = [
  { name: "Brand 01", style: "serif" },
  { name: "BRAND 02", style: "wide" },
  { name: "brand03", style: "mono" },
  { name: "Brand 04", style: "italic" },
  { name: "BRAND·05", style: "wide" },
  { name: "Brand 06", style: "serif" },
  { name: "brand 07", style: "mono" },
  { name: "Brand 08", style: "italic" },
] as const;

export default function Brands() {
  const row = (hidden: boolean) => (
    <ul className={s.row} aria-hidden={hidden || undefined}>
      {BRANDS.map((b, i) => (
        <li key={b.name} className={s.logo} data-style={b.style} data-accent={i % 3}>
          {b.name}
        </li>
      ))}
    </ul>
  );

  return (
    <section className={s.brands} aria-labelledby="brands-title">
      <div className={s.head}>
        <p id="brands-title" className="eyebrow">Brands we have worked with</p>
      </div>
      <div className={s.track}>
        <div className={s.belt}>
          {row(false)}
          {row(true)}
        </div>
      </div>
    </section>
  );
}
