/**
 * De tre pakkene på /pakker. [VELG] Antall enheter per pakke og hva som følger med er forslag.
 * Ingen priser: pris gis etter befaring. Hva hver pakke «ser» må stemme med docs/THREAT_MODEL.md.
 */
import type { PackageKey } from "@/lib/quote";

export type Pkg = {
  key: Exclude<PackageKey, "usikker">;
  name: string;
  forWho: string;
  image: string;
  imageAlt: string;
  scene: string;
  sceneAlt: string;
  items: string[];
  sees: string[];
  limits: string[];
};

export const PACKAGES: Pkg[] = [
  {
    key: "skole",
    name: "Skole",
    forWho: "Én skolebygning med skolegård.",
    image: "pakke-skole",
    imageAlt: "Illustrasjon av skolepakken: en hvit mottakerboks med antenne, et kuppelkamera, en rund mikrofon og en liten mørk PC.",
    scene: "scene-skole",
    sceneAlt: "Illustrasjon: en skole en regnværsdag med en liten sensorboks og et kamera på hjørnet av taket.",
    items: ["1 Remote ID-mottaker", "1 kamera med dronemodell", "1 mikrofonmatrise", "1 lokal server uten vifte"],
    sees: ["Droner som sender Remote ID, også langt unna", "Droner uten ID som kameraet ser eller mikrofonen hører"],
    limits: ["DJI-droner med Remote ID slått av sees bare av kamera og mikrofon. Radiomottaker for DJI kan legges til."],
  },
  {
    key: "hovedkontor",
    name: "Hovedkontor",
    forWho: "Et kontorbygg med tak og nærområde.",
    image: "pakke-hovedkontor",
    imageAlt: "Illustrasjon av hovedkontorpakken: to små mottakerbokser, en større radiomottaker med to antenner, to kameraer, en mikrofon og en rackserver.",
    scene: "scene-hovedkontor",
    sceneAlt: "Illustrasjon: sensorer på taket av et kontorbygg med utsikt over byen og fjorden.",
    items: ["2 Remote ID-mottakere", "1 radiomottaker for DJI DroneID", "2 kameraer med dronemodell", "1 mikrofonmatrise", "1 server"],
    sees: ["Droner som sender Remote ID", "DJI-droner, også med Remote ID slått av", "Droner uten radio som kameraet ser eller mikrofonen hører"],
    limits: ["Hjemmelagde droner og droner styrt gjennom fiber sees bare av kamera og mikrofon."],
  },
  {
    key: "stadion",
    name: "Stadion",
    forWho: "En arena med tribuner, der folk samles.",
    image: "pakke-stadion",
    imageAlt: "Illustrasjon av stadionpakken: fire mottakerbokser, en radiomottaker, fire kameraer, to mikrofoner, et radarpanel og en rackserver.",
    scene: "scene-kontrollrom",
    sceneAlt: "Illustrasjon: en vakt i et kontrollrom ser på en planskisse av stadion, med den opplyste banen bak vinduet.",
    items: [
      "4 Remote ID-mottakere",
      "1 radiomottaker for DJI DroneID",
      "4 kameraer med dronemodell",
      "2 mikrofonmatriser",
      "Radar fra partner, kobles til systemet",
      "1 server",
    ],
    sees: ["Alt i hovedkontorpakken, over et større område", "Med radar: også droner uten radio, som fiberstyrte"],
    limits: ["Radar-tilkoblingen er bygget og testet med simulerte målinger, men ikke med en ekte radar ennå."],
  },
];

/** Følger med alle pakker. Hvert punkt må kunne holdes (se kommentarene). */
export const INCLUDED: { h: string; p: string }[] = [
  // scripts/site_survey.py
  { h: "Måling på stedet før alarm slås på", p: "Vi tar opp lyd og bilde på anlegget og måler hvor mange falske varsler systemet gir der." },
  // python -m dronedetect.doctor; serveren starter ikke med svake passord
  { h: "Sjekket oppsett", p: "Serveren nekter å starte med standardpassord, byttet om koordinater eller kamera uten retning." },
  // /api/health, dronedetect/server/health.py
  { h: "Varsel om sensor som faller ut", p: "Dashbordet viser hvilken sensor som ikke har meldt seg det siste minuttet." },
  // dronedetect/cloud, /dashbord med innlogging
  { h: "Dashbord lokalt og på nett", p: "Vakten ser kartet på anleggets nett. Med innlogging kan dere også se det her, fra hvor som helst." },
];
