import type { CSSProperties } from "react";
import { preload } from "react-dom";
import { Bestillingsskjema } from "@/components/Bestillingsskjema";
import { Bilde } from "@/components/Bilde";
import { Fremdrift } from "@/components/Fremdrift";
import { Ordmerke } from "@/components/Ordmerke";
import { Glodeskala, Temperatur } from "@/components/Skala";
import { brand } from "@/brand";
import {
  bestill,
  bilder,
  bunn,
  grillen,
  hero,
  kvelden,
  materialene,
  meny,
  skala,
  sporsmal,
  varmen,
} from "@/content/side";

const stil = (vars: Record<string, string | number>) => vars as CSSProperties;

export default function Forside() {
  // Stillbildet i ordmerket er det største elementet på første skjerm. Last det med en gang.
  preload("/video/glor-plakat.avif", { as: "image", type: "image/avif", fetchPriority: "high" });
  return (
    <>
      <a className="hopp" href="#innhold">
        Hopp til innholdet
      </a>

      <header className="topp">
        <a className="topp-merke" href="#innhold" aria-label="Glød, til toppen">
          Glød
        </a>
        <nav className="topp-meny" aria-label="Seksjoner">
          <ul>
            {meny.map((m) => (
              <li key={m.href}>
                <a href={m.href}>{m.tekst}</a>
              </li>
            ))}
          </ul>
        </nav>
        <Fremdrift />
        <a className="knapp knapp-lys" href="#bestill">
          Forhåndsbestill
        </a>
      </header>

      <main id="innhold" tabIndex={-1}>
        {/* 1 Hero: svart */}
        <section className="hero" data-trinn="0" aria-label="Glød">
          <p className="hero-hjorne">{hero.hjorne}</p>
          <Ordmerke tekst={brand.navn} hint={hero.hint} />
          <Glodeskala />
          <div className="hero-bunn">
            <p className="ingress">{hero.ingress}</p>
            <div className="handling">
              <a className="knapp" href={hero.cta.href}>
                {hero.cta.tekst}
              </a>
              <a className="lenke" href={hero.sekundar.href}>
                {hero.sekundar.tekst}
              </a>
            </div>
          </div>
        </section>

        {/* 2 Varmen: mørk rød */}
        <section id="varmen" className="seksjon t1" data-trinn="1" aria-labelledby="varmen-tittel">
          <div>
            <Temperatur trinn={1} />
            <div className="varmen-topp">
              <div>
                <h2 id="varmen-tittel" className="tittel">
                  {varmen.tittel}
                </h2>
                <p className="brod">{varmen.tekst}</p>
              </div>
              <figure>
                <Bilde kilde={bilder.ovenfra} sizes="(min-width: 60rem) 38vw, 100vw" />
                <figcaption className="bildetekst">{varmen.bildetekst}</figcaption>
              </figure>
            </div>
            <div className="steg-ramme">
              <div className="steg-skala" aria-hidden="true">
                {skala.map((s) => (
                  <i key={s.trinn} style={{ background: `var(--g${s.trinn})` }} />
                ))}
              </div>
              <ol className="steg">
                {varmen.steg.map((s) => (
                  <li key={s.tittel} style={stil({ "--kol": s.trinn, "--trinn": `var(--g${s.trinn})` })}>
                    <p className="mono">{skala[s.trinn].temp}</p>
                    <h3>{s.tittel}</h3>
                    <p>{s.tekst}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* 3 Grillen: kirsebærrød */}
        <section id="grillen" className="seksjon t2" data-trinn="2" aria-labelledby="grillen-tittel">
          <div>
            <Temperatur trinn={2} />
            <div className="grillen-topp">
              <h2 id="grillen-tittel" className="tittel">
                {grillen.tittel}
              </h2>
              <p className="brod">{grillen.tekst}</p>
            </div>
            <figure className="produkt">
              <div className="produkt-bilde">
                <Bilde kilde={bilder.produkt} sizes="(min-width: 64rem) 36vw, 100vw" />
                <ul className="deler" aria-label="Delene på grillen">
                  {grillen.deler.map((d) => (
                    <li key={d.navn} data-side={d.side} style={stil({ "--x": d.x, "--y": d.y })}>
                      <span className="deler-strek" aria-hidden="true" />
                      <span>{d.navn}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="produkt-gulv" aria-hidden="true" />
            </figure>
          </div>
        </section>

        {/* 4 Materialene: oransje */}
        <section id="materialene" className="seksjon t3" data-trinn="3" aria-labelledby="materialene-tittel">
          <div>
            <Temperatur trinn={3} />
            <div className="materialene">
              <figure>
                <Bilde kilde={bilder.detalj} sizes="(min-width: 60rem) 40vw, 100vw" />
                <figcaption className="bildetekst">{materialene.bildetekst}</figcaption>
              </figure>
              <div>
                <h2 id="materialene-tittel" className="tittel">
                  {materialene.tittel}
                </h2>
                <p className="brod">{materialene.tekst}</p>
                <dl className="spesifikasjoner">
                  {materialene.spesifikasjoner.map((s) => (
                    <div key={s.navn}>
                      <dt>{s.navn}</dt>
                      <dd>{s.verdi ?? <span className="plassholder">PLASSHOLDER</span>}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* 5 Kvelden: gul */}
        <section id="kvelden" className="seksjon t4" data-trinn="4" aria-labelledby="kvelden-tittel">
          <div>
            <Temperatur trinn={4} />
            <h2 id="kvelden-tittel" className="tittel">
              {kvelden.tittel}
            </h2>
            <div className="kvelden">
              {kvelden.bilder.map((b, i) => (
                <figure key={b.bilde}>
                  <Bilde kilde={bilder[b.bilde]} sizes={i === 0 ? "100vw" : "(min-width: 48rem) 50vw, 100vw"} />
                  <figcaption className="bildetekst">{b.tekst}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* 6 Forhåndsbestill: hvit, det varmeste punktet */}
        <section id="bestill" className="seksjon t5" data-trinn="5" aria-labelledby="bestill-tittel">
          <div>
            <Temperatur trinn={5} />
            <div className="bestill">
              <div>
                <h2 id="bestill-tittel" className="tittel">
                  {bestill.tittel}
                </h2>
                <p className="ingress">{bestill.ingress}</p>
              </div>
              <Bestillingsskjema />
            </div>
          </div>
        </section>

        {/* 7 Siste glør: tilbake til svart */}
        <section
          id="sporsmal"
          className="seksjon t0 avkjoling"
          data-trinn="avkjoling"
          aria-labelledby="sporsmal-tittel"
        >
          <div className="avkjoling-stripe" aria-hidden="true" />
          <div>
            <Temperatur trinn={0} tekst="Kaldt kull igjen" />
            <div className="sporsmal">
              <h2 id="sporsmal-tittel" className="tittel">
                {sporsmal.tittel}
              </h2>
              <div className="sporsmal-liste">
                {sporsmal.liste.map((s) => (
                  <details key={s.sporsmal}>
                    <summary>{s.sporsmal}</summary>
                    <p>{s.svar}</p>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bunn">
        <div className="bunn-innhold">
          <p className="bunn-merke" aria-hidden="true">
            {brand.navn}
          </p>
          <div className="mono">
            <p>{bunn.demo}</p>
            <p>
              Firma: {brand.firmanavn} · Org.nr.: {brand.orgnr} · E-post: {brand.epost}
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
