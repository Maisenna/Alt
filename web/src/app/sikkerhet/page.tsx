import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";

export const metadata: Metadata = {
  title: "Personvern og lov – droned",
  description: "Hva droned lagrer, hvordan pilotens posisjon skjermes, og hva loven tillater et anlegg å gjøre mot droner.",
};

export default function SikkerhetPage() {
  return (
    <>
      <Header current="/sikkerhet" />
      <main id="innhold">
        <section className="hero">
          <div className="container">
            <div className="hero-copy">
              <p className="eyebrow muted">Personvern og lov</p>
              <h1 className="t-hero">Oppdag og varsle. Ikke mer.</h1>
              <p className="t-lead muted">
                Her står hva systemet lagrer, hva det viser om piloten, og hvorfor det aldri prøver å stoppe en drone selv.
              </p>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="container prose">
            <h2 id="personvern">Personvern</h2>
            <p>
              Remote ID og DJI DroneID sender pilotens posisjon. Det er personopplysninger. Kamerabilder og lyd kan også være det. Derfor
              er systemet laget slik:
            </p>
            <ul>
              <li>Pilotens posisjon rundes av til 500 meter, og operatør-ID skjules, helt til dronen har utløst alarm.</li>
              <li>Bare varsler lagres. Standard lagringstid er 30 dager, og eldre varsler slettes automatisk hver time.</li>
              <li>Video og lyd blir på sensoren. Bare retning og sikkerhet sendes til serveren.</li>
              <li>Serveren kjører på anleggets eget nettverk. Ingen data sendes til en skytjeneste.</li>
            </ul>
            <p>
              Hvert anlegg må likevel ha sitt eget rettslige grunnlag (som regel berettiget interesse, med en dokumentert
              interesseavveining) og skilting av kameraer. Programvaren erstatter ikke den vurderingen.
            </p>
            <p>Demoen på denne nettsiden bruker oppdiktede drone-ID-er og operatør-ID-er. Ingen ekte personer er med.</p>

            <h2 id="lov">Hva loven tillater</h2>
            <ul>
              <li>
                <strong>Jammere er forbudt.</strong> Ekomloven § 13-2 forbyr å importere, eie, selge og bruke utstyr som forstyrrer
                lovlig elektronisk kommunikasjon. Brudd kan gi bot eller fengsel i inntil seks måneder (
                <a href="https://nkom.no/frekvenser-og-elektronisk-utstyr/jammere-og-repeatere/jammere">Nkom</a>).
              </li>
              <li>
                <strong>Politiet kan gripe inn.</strong> I svar på skriftlig spørsmål Dok. 15:415 (2025–2026) viser justisministeren til
                politiloven § 7 for inngrep mot ulovlig droneflyging, til nødrett etter straffeloven § 17, og til ekomloven § 11-13 for
                bruk av frekvenser mot droner ved fare for liv, helse eller sikkerhet (
                <a href="https://www.stortinget.no/no/Saker-og-publikasjoner/Sporsmal/Skriftlige-sporsmal-og-svar/Skriftlig-sporsmal/?qnid=112321">
                  Stortinget
                </a>
                ).
              </li>
              <li>
                <strong>Remote ID er påbudt for de fleste nye droner.</strong> Siden 1. januar 2024 må droner i klasse C1, C2, C3, C5 og C6,
                og alle droner i spesifikk kategori, sende Remote ID i EU (
                <a href="https://www.easa.europa.eu/en/document-library/general-publications/remote-identification-will-become-mandatory-drones-across">
                  EASA
                </a>
                ). Eldre og hjemmelagde droner kan fortsatt fly lovlig uten.
              </li>
            </ul>
            <p>Det et anlegg kan gjøre er å oppdage, dokumentere og ringe politiet. Det er dette droned er laget for.</p>
            <p className="t-small muted">Dette er ikke juridisk rådgivning.</p>

            <h2 id="grenser">Hva systemet ikke gjør</h2>
            <ul>
              <li>Det jammer, forfalsker signaler eller tar over droner aldri.</li>
              <li>Det finner ikke alle droner. Droner uten radio, også fiberstyrte, ser bare kamera, mikrofon og radar. Systemet kan ta imot data fra en radar, men det er ikke testet med en ekte radar ennå.</li>
              <li>Mikrofonen gir mange falske advarsler, og kan derfor aldri gi alarm alene.</li>
              <li>Det sporer ikke opp piloten for deg. Pilotens posisjon er informasjon til politiet.</li>
            </ul>
          </div>
        </section>
        <div className="spacer-l" />
      </main>
      <Footer />
    </>
  );
}
