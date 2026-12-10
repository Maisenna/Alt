import Link from "next/link";
import { brand } from "@/brand";
import { Button } from "./Button";

const LINKS = [
  { href: "/#dekning", label: "Hva den ser" },
  { href: "/#slik", label: "Slik virker det" },
  { href: "/#resultater", label: "Målte resultater" },
  { href: "/pakker", label: "Pakker" },
  { href: "/sikkerhet", label: "Personvern og lov" },
];

/** Kunngjøringslinje og fast meny. Ordmerket til venstre, som i Rettvis DESIGN.md. */
export function Header({ current }: { current?: string }) {
  return (
    <>
      <a href="#innhold" className="skip-link">
        Hopp til innholdet
      </a>
      <div className="announce">
        <span>Se demoen: kampdag på et eksempelstadion</span>
        <Link href="/dashbord">Åpne dashbordet →</Link>
      </div>
      <header className="topnav">
        <nav className="container topnav-inner" aria-label="Hovedmeny">
          <Link href="/" className="wordmark" aria-label={`${brand.name}, til forsiden`}>
            {brand.name}
          </Link>
          <ul className="topnav-links">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} aria-current={current === l.href ? "page" : undefined}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <Button href="/dashbord">Dashbord</Button>
        </nav>
      </header>
    </>
  );
}
