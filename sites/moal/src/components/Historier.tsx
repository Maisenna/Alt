"use client";
import { useEffect, useRef, useState } from "react";
import { historier } from "@/content/side";
import { Avslor } from "./Avslor";
import { Pil } from "./Ikon";
import { Knapp } from "./Knapp";

// Karusell med fiktive Guide-historier. Aktivt kort vokser og viser tallene; sporet sentrerer det aktive kortet.
export function Historier() {
  const [aktiv, setAktiv] = useState(1);
  const spor = useRef<HTMLDivElement>(null);
  const start = useRef<number | null>(null);
  const n = historier.personer.length;
  const ga = (i: number) => setAktiv((i + n) % n);

  useEffect(() => {
    const plasser = () => {
      const el = spor.current;
      if (!el) return;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const mobil = window.innerWidth < 768;
      const w0 = 21.4375 * rem;
      const wa = mobil ? w0 : 50 * rem;
      const gap = 0.75 * rem;
      const midt = aktiv * (w0 + gap) + wa / 2;
      el.style.transform = `translateX(${el.parentElement!.clientWidth / 2 - midt}px)`;
    };
    plasser();
    window.addEventListener("resize", plasser);
    return () => window.removeEventListener("resize", plasser);
  }, [aktiv]);

  return (
    <section id="historier" className="historier" aria-labelledby="historier-tittel">
      <div className="historier__topp">
        <span className="oyenbryn">{historier.oyenbryn}</span>
        <Avslor som="h2" id="historier-tittel" className="t-h2">
          {historier.tittel}
        </Avslor>
      </div>
      <div
        className="karusell"
        role="region"
        aria-roledescription="carousel"
        aria-label={historier.oyenbryn}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") ga(aktiv + 1);
          if (e.key === "ArrowLeft") ga(aktiv - 1);
        }}
        onPointerDown={(e) => {
          start.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (start.current === null) return;
          const dx = e.clientX - start.current;
          start.current = null;
          if (Math.abs(dx) > 40) ga(aktiv + (dx < 0 ? 1 : -1));
        }}
      >
        <div ref={spor} className="karusell__spor">
          {historier.personer.map((p, i) => (
            <article
              key={p.navn}
              className={`kort${i === aktiv ? " er-aktiv" : ""}`}
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${n}: ${p.navn}`}
              aria-hidden={i !== aktiv}
              inert={i !== aktiv}
              onClick={() => i !== aktiv && setAktiv(i)}
            >
              <div className="kort__media">
                <picture>
                  <source srcSet={`/bilder/${p.bilde}.avif`} type="image/avif" />
                  <img src={`/bilder/${p.bilde}.webp`} alt={`Portrait of ${p.navn}, a fictional Guide`} loading="lazy" width={720} height={1080} />
                </picture>
                <div className="kort__skygge" />
                <span className="pille kort__merke">{historier.merke}</span>
                <div className="kort__bildetekst">
                  <span className="t-h5">{p.navn}</span>
                  <span className="dempet t-body-s">{p.bio}</span>
                </div>
              </div>
              <div className="kort__info">
                <h3 className="t-h4">{p.navn}</h3>
                <p className="dempet">{p.bio}</p>
                <dl className="kort__tall">
                  <div>
                    <dt className="dempet t-body-s">{historier.etiketter.aum}</dt>
                    <dd>{p.aum}</dd>
                  </div>
                  <div>
                    <dt className="dempet t-body-s">{historier.etiketter.folgere}</dt>
                    <dd>{p.folgere}</dd>
                  </div>
                  <div>
                    <dt className="dempet t-body-s">{historier.etiketter.siden}</dt>
                    <dd>{p.siden}</dd>
                  </div>
                </dl>
                <div className="kort__cta">
                  <p className="dempet">{historier.inspirert}</p>
                  <Knapp tekst={historier.knapp} storrelse="l" venteliste />
                </div>
              </div>
            </article>
          ))}
        </div>
        <div className="karusell__nav">
          <button type="button" className="karusell__pil" onClick={() => ga(aktiv - 1)} aria-label={historier.forrige}>
            <Pil retning="venstre" />
          </button>
          <div className="karusell__prikker">
            {historier.personer.map((p, i) => (
              <button
                key={p.navn}
                type="button"
                className={`karusell__prikk${i === aktiv ? " er-aktiv" : ""}`}
                aria-label={`Show story ${i + 1}: ${p.navn}`}
                aria-current={i === aktiv ? "true" : undefined}
                onClick={() => setAktiv(i)}
              />
            ))}
          </div>
          <button type="button" className="karusell__pil" onClick={() => ga(aktiv + 1)} aria-label={historier.neste}>
            <Pil />
          </button>
        </div>
        <p className="sr-only" aria-live="polite">
          {`Story ${aktiv + 1} of ${n}: ${historier.personer[aktiv].navn}`}
        </p>
      </div>
    </section>
  );
}
