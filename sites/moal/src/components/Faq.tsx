"use client";
import { useState } from "react";
import { faq } from "@/content/side";
import { Avslor } from "./Avslor";
import { Pil } from "./Ikon";

// Trekkspill. Ett svar åpent om gangen, som hos referansen.
export function Faq() {
  const [apen, setApen] = useState<number | null>(null);
  return (
    <section id="faq" className="faq" aria-labelledby="faq-tittel">
      <div className="rutenett">
        <Avslor som="h2" id="faq-tittel" className="t-h4 faq__tittel">
          {faq.tittel}
        </Avslor>
        <div className="faq__innhold">
          <div className="faq__hode">
            <p className="t-body-s dempet">{faq.visning(faq.sporsmal.length, faq.totalt)}</p>
            <span className="pille faq__alle" title="PLASSHOLDER: full FAQ page">
              {faq.alle}
              <Pil />
            </span>
          </div>
          <ul>
            {faq.sporsmal.map((s, i) => {
              const er = apen === i;
              return (
                <li key={s.s} className={`faq__rad${er ? " er-apen" : ""}`}>
                  <h3>
                    <button
                      type="button"
                      className="faq__knapp"
                      aria-expanded={er}
                      aria-controls={`faq-svar-${i}`}
                      id={`faq-sp-${i}`}
                      onClick={() => setApen(er ? null : i)}
                    >
                      {s.s}
                      <span className="faq__ikon" aria-hidden="true" />
                    </button>
                  </h3>
                  <div className="faq__svar" id={`faq-svar-${i}`} role="region" aria-labelledby={`faq-sp-${i}`} inert={!er}>
                    <div>
                      <p>{s.sv}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
