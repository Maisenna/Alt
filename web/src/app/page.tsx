import Link from "next/link";
import { Button } from "@/components/Button";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { MapView } from "@/components/MapView";
import { TrackingHero } from "@/components/TrackingHero";
import { Picture } from "@/components/Picture";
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

export default function Home() {
  const m = keyMoments(scenario);
  const ctaT = m.zoneAlarm ?? 0;
  return (
    <>
      <Header />
      <main id="innhold">
        <TrackingHero />

        <section id="dekning" className="section">
          <div className="container">
            <div className="section-head">
              <h2 className="t-h2">Ingen sensor ser alle droner.</h2>
              <p className="t-sub muted">
                Droner som sender ID er enkle å finne langt unna. Droner uten radio, også de som styres gjennom fiber, ser bare kamera,
                mikrofon og radar. Derfor kombinerer vi sensorene.
              </p>
            </div>
            <div className="table-wrap">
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
          <div className="container">
            <div className="section-head">
              <h2 className="t-h2">Fra sensor til vakt på sekunder.</h2>
            </div>
            <Architecture />
            <div className="spacer-m" />
            <ExplainerVideo />
          </div>
        </section>

        <section id="resultater" className="section">
          <div className="container">
            <div className="section-head">
              <h2 className="t-h2">Testet mot fasiter vi ikke har laget selv.</h2>
              <p className="t-sub muted">Hvert tall kommer fra en test i kodelageret, og vi viser det som ikke holder også.</p>
            </div>
            <div className="results">
              {RESULTS.map((r) => (
                <div key={r.id} className="result">
                  <p className="result-num">{r.number}</p>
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
          <div className="container">
            <div className="section-head">
              <h2 id="pakker-tittel" className="t-h2">
                Skole, hovedkontor eller stadion.
              </h2>
              <p className="t-sub muted">Ferdige pakker med sensorer, server og oppsett. Pris etter befaring.</p>
            </div>
            <ul className="pkg-teaser">
              {PACKAGES.map((p) => (
                <li key={p.key}>
                  <Link href={`/pakker#pkg-${p.key}`} className="pkg-teaser-link">
                    <span className="frame brackets" data-reveal>
                      <Picture name={p.image} alt={p.imageAlt} sizes="(min-width: 900px) 33vw, 100vw" />
                    </span>
                    <h3 className="t-card">{p.name}</h3>
                    <p className="muted">{p.forWho}</p>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mono-cap" style={{ marginTop: 12 }}>
              Illustrasjoner laget med AI. De viser ikke ekte utstyr eller installasjoner.
            </p>
            <p style={{ marginTop: 28 }}>
              <Button href="/pakker">Se pakkene og be om tilbud</Button>
            </p>
          </div>
        </section>

        <section className="dark" aria-labelledby="lov-tittel">
          <div className="container law">
            <div>
              <h2 id="lov-tittel" className="t-h2">
                Vi varsler. Politiet griper inn.
              </h2>
              <p className="dark-intro">
                I Norge er det forbudt for andre enn myndighetene å ha eller bruke jammere. Å stoppe en drone er en oppgave for politiet.
              </p>
              <p style={{ marginTop: 24 }}>
                <Link href="/sikkerhet" className="dark-link">
                  Les mer om personvern og lov
                </Link>
              </p>
            </div>
            <ul className="law-list">
              {[
                ["Bare deteksjon.", "Systemet sender ingenting som forstyrrer, jammer eller tar over droner."],
                ["Grov pilotposisjon.", "Pilotens posisjon rundes av til 500 meter, og operatør-ID skjules, til det er alarm."],
                ["Kort lagring.", "Bare varsler lagres, og de slettes etter 30 dager."],
                ["Rådata blir lokalt.", "Video og lyd blir på sensoren. Bare retning og sikkerhet sendes videre."],
              ].map(([h, p]) => (
                <li key={h}>
                  <strong>{h}</strong> {p}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section closing" aria-labelledby="demo-tittel">
          <div className="container closing-grid">
            <div className="closing-copy">
              <h2 id="demo-tittel" className="t-h2">
                Se en kampdag i dashbordet.
              </h2>
              <p className="t-sub muted">
                Fem kontakter på fem minutter: to droner med Remote ID, én uten ID, en fugl og en falsk lyd. Laget av ekte opptak.
              </p>
              <p style={{ marginTop: 24 }}>
                <Button href="/dashbord">Åpne dashbordet</Button>
              </p>
            </div>
            <figure className="closing-map frame brackets" data-reveal>
              <MapView scenario={scenario} t={ctaT} radius={2000} title="Planskisse av eksempelstadion med droner, sensorer og sikringssone" />
              <figcaption className="mono-cap">
                Fra demoen, {mmss(ctaT)} ut i kampen: en drone med Remote ID flyr inn i sikringssonen og gir alarm.
              </figcaption>
            </figure>
          </div>
        </section>
      </main>
      <Footer />
      <RevealObserver />
    </>
  );
}
