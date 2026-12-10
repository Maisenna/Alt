import Link from "next/link";
import { Button } from "@/components/Button";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { MapView } from "@/components/MapView";
import { HeroVideo } from "@/components/HeroVideo";
import { IllustrationTag, Picture } from "@/components/Picture";
import { RevealObserver } from "@/components/RevealObserver";
import { PACKAGES } from "@/content/packages";
import { RESULTS } from "@/content/results";
import { Architecture } from "@/components/Architecture";
import { ResultCharts } from "@/components/ResultCharts";
import { ExplainerVideo } from "@/components/ExplainerVideo";
import { scenario } from "@/content/scenario";
import { mmss } from "@/lib/format";
import { keyMoments } from "@/lib/scenarioMoments";

type Mark = "ja" | "delvis" | "nei";

const SENSORS = ["Remote ID", "DJI DroneID", "Kamera", "Mikrofon", "Radar"];

const CLASSES: { name: string; sub: string; marks: Mark[] }[] = [
  { name: "Drone med Remote ID", sub: "De fleste nye droner i EU siden 2024", marks: ["ja", "ja", "delvis", "delvis", "ja"] },
  { name: "DJI uten Remote ID", sub: "Eldre DJI, eller Remote ID slått av", marks: ["nei", "ja", "delvis", "delvis", "ja"] },
  { name: "Hjemmelaget FPV", sub: "Radiostyrt, uten ID og posisjon", marks: ["nei", "nei", "delvis", "delvis", "ja"] },
  { name: "Autonom uten radio", sub: "Flyr en forhåndslagret rute", marks: ["nei", "nei", "delvis", "delvis", "ja"] },
  { name: "Fiberoptisk FPV", sub: "Styres gjennom en tynn fiber, ingen radio", marks: ["nei", "nei", "delvis", "delvis", "ja"] },
];

const MARK_TEXT: Record<Mark, string> = { ja: "Ja", delvis: "Delvis", nei: "Nei" };
const MARK_ICON: Record<Mark, string> = { ja: "●", delvis: "◐", nei: "○" };

const STEPS = [
  {
    h: "Sensorene lytter og ser",
    p: "En Remote ID-mottaker leser det dronene selv sender. En radiomottaker leser DJI DroneID. Et kamera med AI og en mikrofon finner droner som ikke sender noe.",
  },
  {
    h: "Alt blir ett spor per drone",
    p: "Fusjonsmotoren slår sammen det sensorene ser til ett spor per drone, med posisjon, retning og fart.",
  },
  {
    h: "Tre nivåer",
    p: "Info: drone langt unna. Advarsel: drone innenfor 1 km, eller én usikker sensor. Alarm: drone inne i sikringssonen, kameraet følger den i minst 3 sekunder, eller to ulike sensorer er enige.",
  },
  {
    h: "Vakten handler",
    p: "Dashbordet viser hvor dronen er, og ved alarm hvor piloten står. Vakten kan flytte folk i ly og ringe politiet. Systemet stopper ikke dronen.",
  },
];

export default function Home() {
  const m = keyMoments(scenario);
  const heroT = m.zoneAlarm ?? 0;
  const ctaT = m.cameraAlarm ?? 0;
  return (
    <>
      <Header />
      <main id="innhold">
        <section className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <p className="eyebrow muted">Dronevarsling for skoler, kontorer og stadioner</p>
              <h1 className="t-hero">Vit når en drone nærmer seg.</h1>
              <p className="t-lead muted">
                droned samler Remote ID, DJI DroneID, kamera og mikrofon i ett kart. Vakten får advarsel tidlig og alarm når det gjelder.
                Systemet oppdager og varsler. Det stopper aldri dronen selv.
              </p>
              <div className="hero-actions">
                <Button href="/dashbord">Se demoen</Button>
                <Button href="/#dekning" variant="secondary">
                  Hva den ser
                </Button>
              </div>
            </div>
            <figure className="hero-figure">
              <MapView scenario={scenario} t={heroT} radius={2000} title="Planskisse av eksempelstadion med droner, sensorer og sikringssone" />
              <figcaption>
                Fra demoen, {mmss(heroT)} ut i kampen: en drone med Remote ID flyr inn i sikringssonen og gir alarm.
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="container" aria-label="Stadion i skumringen med en sensormast på taket">
          <HeroVideo label="Illustrasjon: et stadion i skumringen med en liten sensormast på takkanten. Videoen har ikke lyd." />
        </section>

        <section className="section">
          <ul className="container facts">
            <li>Bare deteksjon, aldri jamming</li>
            <li>Kjører på anleggets eget nettverk</li>
            <li>Pilotposisjon vises grovt til det er alarm</li>
            <li>Varsler slettes etter 30 dager</li>
          </ul>
        </section>

        <section id="dekning" className="section">
          <div className="spacer-l" />
          <div className="container">
            <div className="section-head" data-reveal>
              <p className="eyebrow muted">Hva den ser</p>
              <h2 className="t-h2">Ingen sensor ser alle droner.</h2>
              <p className="t-sub muted">
                Droner som sender ID er enkle å finne langt unna. Droner uten radio, også de som styres gjennom fiber, ser bare kamera,
                mikrofon og radar. Derfor kombinerer vi sensorene.
              </p>
            </div>
            <div className="table-wrap" data-reveal>
              <table className="cover">
                <caption className="sr-only">Hvilken sensor som finner hvilken type drone</caption>
                <thead>
                  <tr>
                    <th scope="col">Type drone</th>
                    {SENSORS.map((s) => (
                      <th key={s} scope="col">
                        {s}
                        {s === "Radar" && <span className="sub">kan kobles til, ikke testet</span>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {CLASSES.map((c) => (
                    <tr key={c.name}>
                      <th scope="row">
                        {c.name}
                        <span className="sub">{c.sub}</span>
                      </th>
                      {c.marks.map((mk, i) => (
                        <td key={i} data-label={SENSORS[i]}>
                          <span className={`mark mark-${mk === "ja" ? "yes" : mk === "delvis" ? "part" : "no"}`}>
                            <span aria-hidden="true">{MARK_ICON[mk]}</span> {MARK_TEXT[mk]}
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="t-small muted" style={{ marginTop: 12, lineHeight: 1.5 }}>
              «Delvis» betyr at dronen må være innenfor rekkevidde og synsfelt, og at fugler, fly og støy kan gi falske varsler.
            </p>
          </div>
        </section>

        <section id="slik" className="section">
          <div className="spacer-l" />
          <div className="container">
            <div className="section-head" data-reveal>
              <p className="eyebrow muted">Slik virker det</p>
              <h2 className="t-h2">Fra sensor til vakt på sekunder.</h2>
            </div>
            <ol className="steps">
              {STEPS.map((s, i) => (
                <li key={s.h} data-reveal data-delay={i * 80}>
                  <span className="step-no">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <h3>{s.h}</h3>
                    <p>{s.p}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="spacer-m" />
            <ExplainerVideo />
            <div className="spacer-m" />
            <Architecture />
          </div>
        </section>

        <section id="resultater" className="section">
          <div className="spacer-l" />
          <div className="container">
            <div className="section-head" data-reveal>
              <p className="eyebrow muted">Målte resultater</p>
              <h2 className="t-h2">Testet mot fasiter vi ikke har laget selv.</h2>
              <p className="t-sub muted">
                Hvert tall kommer fra en test i kodelageret, og vi viser det som ikke holder også.
              </p>
            </div>
            <div className="results">
              {RESULTS.map((r) => (
                <div key={r.id} className="result" data-reveal>
                  <div>
                    <p className="result-num">{r.number}</p>
                  </div>
                  <div>
                    <h3>{r.title}</h3>
                    <p style={{ marginTop: 6 }}>{r.text}</p>
                    <p className="result-src" style={{ marginTop: 6 }}>
                      Kilde: {r.source}
                    </p>
                  </div>
                  <div>
                    <span className={`badge badge-${r.status}`}>{r.statusLabel}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="spacer-m" />
            <ResultCharts />
          </div>
        </section>

        <section id="pakker" className="section" aria-labelledby="pakker-tittel">
          <div className="spacer-l" />
          <div className="container">
            <div className="section-head" data-reveal>
              <p className="eyebrow muted">Pakker</p>
              <h2 id="pakker-tittel" className="t-h2">
                Skole, hovedkontor eller stadion.
              </h2>
              <p className="t-sub muted">Ferdige pakker med sensorer, server og oppsett. Pris etter befaring.</p>
            </div>
            <ul className="pkg-teaser">
              {PACKAGES.map((p) => (
                <li key={p.key} data-reveal>
                  <Link href={`/pakker#pkg-${p.key}`} className="pkg-teaser-link">
                    <figure className="pkg-media">
                      <Picture name={p.image} alt={p.imageAlt} sizes="(min-width: 900px) 33vw, 100vw" />
                      <figcaption>
                        <IllustrationTag />
                      </figcaption>
                    </figure>
                    <h3 className="t-card">{p.name}</h3>
                    <p className="muted">{p.forWho}</p>
                  </Link>
                </li>
              ))}
            </ul>
            <p style={{ marginTop: 24 }}>
              <Button href="/pakker">Se pakkene og be om tilbud</Button>
            </p>
          </div>
        </section>

        <div className="spacer-l" />
        <section className="dark" aria-labelledby="lov-tittel">
          <div className="container">
            <div className="dark-head">
              <p className="eyebrow" style={{ color: "var(--on-dark-muted)" }}>
                Lov og personvern
              </p>
              <h2 id="lov-tittel" className="t-h2" style={{ marginTop: 16 }}>
                Vi varsler. Politiet griper inn.
              </h2>
              <p className="dark-intro">
                I Norge er det forbudt for andre enn myndighetene å ha eller bruke jammere. Å stoppe en drone er en oppgave for politiet.
              </p>
            </div>
            <div className="cells cells-4">
              {[
                ["Bare deteksjon", "Systemet sender ingenting som forstyrrer, jammer eller tar over droner."],
                ["Grov pilotposisjon", "Pilotens posisjon rundes av til 500 meter, og operatør-ID skjules, til det er alarm."],
                ["Kort lagring", "Bare varsler lagres, og de slettes etter 30 dager."],
                ["Rådata blir lokalt", "Video og lyd blir på sensoren. Bare retning og sikkerhet sendes videre."],
              ].map(([h, p]) => (
                <div className="cell" key={h}>
                  <div>
                    <h3>{h}</h3>
                    <p>{p}</p>
                  </div>
                </div>
              ))}
            </div>
            <p style={{ marginTop: 32 }}>
              <a href="/sikkerhet" className="read-more" style={{ color: "var(--on-dark-soft)" }}>
                ↳ Les mer om personvern og lov
              </a>
            </p>
          </div>
        </section>

        <div className="cta-wrap">
          <div className="cta-card">
            <div className="cta-copy">
              <h2 className="t-h2b">Se en kampdag i dashbordet.</h2>
              <p style={{ color: "var(--on-dark-soft)" }}>
                Fem kontakter på fem minutter: to droner med Remote ID, én uten ID, en fugl og en falsk lyd. Laget av ekte opptak.
              </p>
            </div>
            <div className="cta-media">
              <MapView scenario={scenario} t={ctaT} radius={600} title="Nærbilde fra demoen: kamera og mikrofon er enige om en drone uten ID" />
            </div>
            <div className="cta-action">
              <Button href="/dashbord" variant="secondary">
                Åpne dashbordet
              </Button>
            </div>
          </div>
        </div>
      </main>
      <Footer />
      <RevealObserver />
    </>
  );
}
