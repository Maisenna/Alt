import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { IllustrationTag, Picture } from "@/components/Picture";
import { QuoteForm } from "@/components/QuoteForm";
import { INCLUDED, PACKAGES } from "@/content/packages";

export const metadata: Metadata = {
  title: "Pakker og tilbud – droned",
  description: "Tre pakker for skole, hovedkontor og stadion. Be om tilbud: vi kommer på befaring og gir pris etterpå.",
};

export default function PakkerPage() {
  return (
    <>
      <Header current="/pakker" />
      <main id="innhold">
        <section className="section">
          <div className="spacer-l" />
          <div className="container">
            <div className="section-head">
              <p className="eyebrow muted">Pakker</p>
              <h1 className="t-h2">Tre pakker. Pris etter befaring.</h1>
              <p className="t-sub muted">
                Hvert sted er ulikt. Vi kommer på befaring, måler hvor mange falske varsler stedet gir, og foreslår hvor sensorene skal stå.
                Deretter får dere en fast pris.
              </p>
            </div>

            <div className="pkg-grid">
              {PACKAGES.map((p) => (
                <article key={p.key} className="pkg" aria-labelledby={`pkg-${p.key}`}>
                  <figure className="pkg-media">
                    <Picture name={p.image} alt={p.imageAlt} sizes="(min-width: 1100px) 33vw, (min-width: 700px) 50vw, 100vw" />
                    <figcaption>
                      <IllustrationTag />
                    </figcaption>
                  </figure>
                  <div className="pkg-body">
                    <h2 id={`pkg-${p.key}`} className="t-card">
                      {p.name}
                    </h2>
                    <p className="muted">{p.forWho}</p>
                    <h3 className="pkg-sub">Dette følger med</h3>
                    <ul className="pkg-list">
                      {p.items.map((i) => (
                        <li key={i}>{i}</li>
                      ))}
                    </ul>
                    <h3 className="pkg-sub">Den ser</h3>
                    <ul className="pkg-list">
                      {p.sees.map((i) => (
                        <li key={i}>{i}</li>
                      ))}
                    </ul>
                    <h3 className="pkg-sub">Grenser</h3>
                    <ul className="pkg-list pkg-limits">
                      {p.limits.map((i) => (
                        <li key={i}>{i}</li>
                      ))}
                    </ul>
                    <a className="btn btn-secondary btn-block" href={`?pakke=${p.key}#tilbud`}>
                      <span className="btn-label">Be om tilbud på {p.name.toLowerCase()}</span>
                    </a>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" aria-labelledby="inkludert-tittel">
          <div className="spacer-l" />
          <div className="container">
            <div className="section-head">
              <p className="eyebrow muted">I alle pakker</p>
              <h2 id="inkludert-tittel" className="t-h2">
                Laget for å virke når det gjelder.
              </h2>
            </div>
            <ul className="included">
              {INCLUDED.map((x) => (
                <li key={x.h}>
                  <h3>{x.h}</h3>
                  <p>{x.p}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section" aria-labelledby="steder-tittel">
          <div className="spacer-l" />
          <div className="container">
            <div className="section-head">
              <p className="eyebrow muted">Hvor den står</p>
              <h2 id="steder-tittel" className="t-h2">
                Små bokser på taket. Kartet hos vakten.
              </h2>
            </div>
            <div className="scene-grid">
              {PACKAGES.map((p) => (
                <figure key={p.scene} className="scene">
                  <Picture name={p.scene} alt={p.sceneAlt} sizes="(min-width: 900px) 33vw, 100vw" />
                  <figcaption>
                    <IllustrationTag /> {p.name}
                  </figcaption>
                </figure>
              ))}
            </div>
            <p className="t-small muted" style={{ marginTop: 12 }}>
              Bildene er laget med AI og viser ikke ekte installasjoner.
            </p>
          </div>
        </section>

        <section id="tilbud" className="section" aria-labelledby="tilbud-tittel">
          <div className="spacer-l" />
          <div className="container quote-wrap">
            <div className="section-head">
              <p className="eyebrow muted">Tilbud</p>
              <h2 id="tilbud-tittel" className="t-h2">
                Be om befaring og tilbud.
              </h2>
              <p className="t-sub muted">Vi svarer på e-post. Ingen betaling, ingen binding.</p>
            </div>
            <QuoteForm />
          </div>
          <div className="spacer-xl" />
        </section>
      </main>
      <Footer />
    </>
  );
}
