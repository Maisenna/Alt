import Link from "next/link";
import { brand } from "@/brand";

export function Footer() {
  return (
    <footer className="foot">
      <div className="container">
        <div className="foot-grid">
          <div>
            <p className="wordmark">{brand.name}</p>
            <p className="muted" style={{ marginTop: 8, maxWidth: 360, lineHeight: 1.5 }}>
              {brand.tagline}.
            </p>
          </div>
          <nav aria-label="Produkt">
            <h2>Produkt</h2>
            <ul>
              <li><Link href="/#dekning">Hva den ser</Link></li>
              <li><Link href="/#slik">Slik virker det</Link></li>
              <li><Link href="/#resultater">Målte resultater</Link></li>
              <li><Link href="/dashbord">Dashbord (demo)</Link></li>
            </ul>
          </nav>
          <nav aria-label="Trygghet">
            <h2>Trygghet</h2>
            <ul>
              <li><Link href="/sikkerhet">Personvern</Link></li>
              <li><Link href="/sikkerhet#lov">Hva loven tillater</Link></li>
              <li><Link href="/sikkerhet#grenser">Hva systemet ikke gjør</Link></li>
            </ul>
          </nav>
        </div>
        <p className="foot-legal">{brand.legal}</p>
        <p className="foot-legal">© 2026 {brand.company}</p>
      </div>
    </footer>
  );
}
