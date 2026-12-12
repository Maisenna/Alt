"use client";
import { useEffect, useRef, useState } from "react";
import { brand } from "@/brand";
import { bunn } from "@/content/side";
import { Avslor } from "./Avslor";
import { Info, Merke } from "./Ikon";
import { Knapp } from "./Knapp";
import { redusertBevegelse, startRulling } from "./rulling";
import { Telefon, TelefonApp } from "./TelefonApp";

const lenke = (t: string) =>
  ({ FAQ: "#faq", "Hall of Fame": "#legender", "Become a Guide": "#top" })[t] ?? "#";

// Siste skjerm: festet bakgrunnsbilde som blir uskarpt når footeren rulles inn, lysring, telefoner som bytter skjerm.
export function Bunn() {
  const seksjon = useRef<HTMLElement>(null);
  const footer = useRef<HTMLElement>(null);
  const [skjerm, setSkjerm] = useState(0);

  useEffect(() => {
    if (redusertBevegelse()) return;
    const { ScrollTrigger } = startRulling();
    const st = ScrollTrigger.create({
      trigger: footer.current,
      start: "top bottom",
      end: "top 30%",
      scrub: true,
      onUpdate: (s) => seksjon.current?.style.setProperty("--uskarp", s.progress.toFixed(3)),
    });
    const id = window.setInterval(() => setSkjerm((s) => (s + 1) % 3), 3000);
    return () => {
      st.kill();
      window.clearInterval(id);
    };
  }, []);

  return (
    <section ref={seksjon} className="bunn" data-theme="dark" aria-labelledby="bunn-tittel">
      <div className="bunn__bakgrunn" aria-hidden="true">
        <div className="bunn__bakgrunn-fest">
          <picture>
            <source media="(max-width: 767px)" srcSet="/bilder/bunn-960.avif" type="image/avif" />
            <source srcSet="/bilder/bunn.avif" type="image/avif" />
            <img src="/bilder/bunn.webp" alt="" loading="lazy" />
          </picture>
          <div className="bunn__fade" />
          <div className="bunn__uskarp" />
          <span className="bunn__ring" />
        </div>
      </div>

      <div className="bunn__forside">
        <div className="bunn__lockup">
          <Avslor som="h2" id="bunn-tittel" className="t-h3">
            {bunn.tittel}
          </Avslor>
          <Knapp tekst={bunn.knapp} storrelse="l" venteliste />
        </div>
        <div className="bunn__telefoner">
          <Telefon>
            <div className="skjermer">
              {[0, 1, 2].map((i) => (
                <div key={i} className={i === skjerm ? "er-aktiv" : i === (skjerm + 2) % 3 ? "var-aktiv" : ""} style={{ paddingTop: "2rem" }}>
                  <TelefonApp variant={i} />
                </div>
              ))}
            </div>
          </Telefon>
        </div>
      </div>

      <footer ref={footer} className="footer">
        <div className="footer__kolonner">
          {bunn.kolonner.slice(0, 2).map((k) => (
            <Kolonne key={k.tittel} {...k} />
          ))}
          <div className="footer__info">
            <span className="pille pille--glass">
              <Info />
              {bunn.info}
            </span>
          </div>
          <Kolonne {...bunn.kolonner[2]} />
        </div>
        <div className="footer__bunn">
          <p className="footer__ansvar">{bunn.ansvar}</p>
          <div className="footer__merke">
            <span className="footer__logo">
              <Merke />
              {brand.navn}
            </span>
            <span className="footer__laget">
              {bunn.merke} · {brand.laget}
            </span>
          </div>
        </div>
      </footer>
    </section>
  );
}

function Kolonne({ tittel, lenker }: { tittel: string; lenker: string[] }) {
  return (
    <nav className="footer__kolonne" aria-label={tittel}>
      <h2>{tittel}</h2>
      <ul>
        {lenker.map((l) => (
          <li key={l}>
            <a href={lenke(l)}>{l}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
