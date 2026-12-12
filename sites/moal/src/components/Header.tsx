"use client";
import { useEffect, useRef, useState } from "react";
import { header } from "@/content/side";
import { Info, Merke } from "./Ikon";
import { Rull } from "./Rull";
import { startRulling } from "./rulling";

// Fast header. Bytter til mørke piller over lyse seksjoner (data-theme="light"), som referansen.
export function Header() {
  const [apen, setApen] = useState(false);
  const menyRef = useRef<HTMLDivElement>(null);
  const knappRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const { ScrollTrigger } = startRulling();
    const html = document.documentElement;
    const triggere: ReturnType<typeof ScrollTrigger.create>[] = [];
    Array.from(document.querySelectorAll<HTMLElement>("[data-theme]")).map((el) =>
      ScrollTrigger.create({
        trigger: el,
        start: "top top+=36",
        end: "bottom top+=36",
        onToggle: () => {
          const aktiv = triggere.filter((t) => t.isActive).pop();
          html.dataset.header = aktiv ? ((aktiv.trigger as HTMLElement).dataset.theme ?? "dark") : "dark";
        },
      }),
    ).forEach((t) => triggere.push(t));
    return () => triggere.forEach((t) => t.kill());
  }, []);

  useEffect(() => {
    if (!apen) return;
    const lukk = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setApen(false);
        knappRef.current?.focus();
      }
    };
    const klikk = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!menyRef.current?.contains(t) && !knappRef.current?.contains(t)) setApen(false);
    };
    document.addEventListener("keydown", lukk);
    document.addEventListener("click", klikk);
    menyRef.current?.querySelector("a")?.focus();
    return () => {
      document.removeEventListener("keydown", lukk);
      document.removeEventListener("click", klikk);
    };
  }, [apen]);

  return (
    <>
      <a className="hopp knapp knapp--solid" href="#innhold">
        {header.hopp}
      </a>
      <header className="header">
        <div className="header__venstre">
          <a className="header__logo" href="#top" aria-label="moal, to top">
            <Merke />
          </a>
          <button
            ref={knappRef}
            type="button"
            className="header__meny"
            aria-expanded={apen}
            aria-controls="meny"
            onClick={() => setApen((a) => !a)}
            data-rull-hover=""
          >
            <span className="meny-ikon" aria-hidden="true">
              <span />
              <span />
            </span>
            <Rull tekst={apen ? header.lukk : header.meny} />
          </button>
        </div>
        <div className="header__hoyre">
          <span className="pille pille--glass header__info">
            <Info />
            {header.info}
          </span>
          <button type="button" className="knapp knapp--solid" data-venteliste="">
            <Rull tekst={header.cta} />
          </button>
        </div>
      </header>
      <div id="meny" ref={menyRef} className={`meny${apen ? " er-apen" : ""}`} aria-hidden={!apen} inert={!apen}>
        <nav aria-label="Main">
          <ul className="meny__lenker">
            {header.lenker.map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={() => setApen(false)} data-rull-hover="">
                  <Rull tekst={l.tekst} />
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p className="meny__note">{header.menyNote}</p>
      </div>
    </>
  );
}
