import Link from "next/link";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer__row">
        <span>&copy; 2026 asquared</span>
        <a href="mailto:asquared.ashen@gmail.com">asquared.ashen@gmail.com</a>
        <div className="footer__links">
          <Link href="/studio">Studio</Link>
          <Link href="/services">Services</Link>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
        </div>
      </div>
      <p className="footer__credits">All films, photographs and designs by asquared. No use without permission.</p>
    </footer>
  );
}
