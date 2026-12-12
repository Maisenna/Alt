// All tekst på forsiden. Glød er et demomerke: mål, pris og datoer som ikke er kjent, er merket PLASSHOLDER.

export type Bildekilde = {
  navn: string;
  bredder: readonly number[];
  forhold: number; // bredde / høyde
  alt: string;
};

/** Glødeskalaen: omtrentlige glødefarger for kull og metall, slik smeder leser varme. */
export const skala = [
  { trinn: 0, navn: "Svart", temp: "kaldt kull" },
  { trinn: 1, navn: "Mørk rød", temp: "ca. 600 °C" },
  { trinn: 2, navn: "Kirsebærrød", temp: "ca. 800 °C" },
  { trinn: 3, navn: "Oransje", temp: "ca. 1 000 °C" },
  { trinn: 4, navn: "Gul", temp: "ca. 1 100 °C" },
  { trinn: 5, navn: "Hvit", temp: "ca. 1 300 °C" },
] as const;

export type Trinn = (typeof skala)[number]["trinn"];

export const bilder = {
  produkt: {
    navn: "produkt",
    bredder: [640, 1080, 1600],
    forhold: 1669 / 2216,
    alt: "Glød-grillen: en matt svart ståltrommel på tre skrå ben i ask, med flatt lokk, håndtak i ask og to spjeld i børstet stål.",
  },
  ovenfra: {
    navn: "ovenfra",
    bredder: [640, 1080],
    forhold: 1080 / 1350,
    alt: "Sett rett ned i trommelen: glødende kull med hvit aske under en rund rist av støpejern.",
  },
  detalj: {
    navn: "detalj",
    bredder: [640, 1080],
    forhold: 1080 / 1350,
    alt: "Nærbilde av lokket: håndtak i ask på to stolper av børstet stål, og spjeldet med en stripe glød.",
  },
  hytte: {
    navn: "hytte",
    bredder: [800, 1400, 2000],
    forhold: 2000 / 1328,
    alt: "Hytteterrasse i furuskog i skumringen. Lokket er løftet av, og to hender snur fisk og grønnsaker på risten.",
  },
  svaberg: {
    navn: "svaberg",
    bredder: [800, 1400],
    forhold: 1400 / 930,
    alt: "Grillen på svaberg ved sjøen i blåtimen, med et grått ullpledd og to emaljekopper på steinen.",
  },
  vinter: {
    navn: "vinter",
    bredder: [800, 1400],
    forhold: 1400 / 930,
    alt: "Grillen i nysnø utenfor en tømmerhytte en vinterkveld. Spjeldene gløder oransje, og det stiger litt røyk.",
  },
} as const satisfies Record<string, Bildekilde>;

export const meny = [
  { href: "#varmen", tekst: "Varmen" },
  { href: "#grillen", tekst: "Grillen" },
  { href: "#kvelden", tekst: "Kvelden" },
  { href: "#sporsmal", tekst: "Spørsmål" },
] as const;

export const hero = {
  ingress: "En kullgrill i svart stål. Siden varmes opp mens du ruller, fra kaldt kull til hvit glød.",
  hint: "Pust på glørne",
  cta: { href: "#bestill", tekst: "Forhåndsbestill" },
  sekundar: { href: "#grillen", tekst: "Se grillen" },
  hjorne: "Glødefargene er skalaen smeder leser varme etter.",
};

export const varmen = {
  tittel: "Kull trenger tid.",
  tekst:
    "Det er ikke flammen du griller på, men glørne under den. Glød er bygget for de minuttene mellom fyrstikken og maten: en trommel som holder på varmen, og to spjeld som styrer hvor mye luft kullet får.",
  steg: [
    { trinn: 1, tittel: "Tenn", tekst: "Kullet tar fyr nederst i trommelen. Lokket står av." },
    { trinn: 3, tittel: "Hvit aske", tekst: "Flammene legger seg. Når kullet er grått av aske, er varmen jevn." },
    { trinn: 4, tittel: "Mer luft", tekst: "Åpne spjeldene, så får du flamme igjen. Lukk dem, så slokner glørne." },
  ],
  bildetekst: "Rett ned i trommelen. Risten er av støpejern.",
};

export const grillen = {
  tittel: "En trommel av stål på tre ben av ask.",
  tekst: "Ingen kule, ingen hjul. Lokket løftes rett av, og spjeldene sitter der hånden finner dem.",
  deler: [
    { navn: "Håndtak i ask", x: 58, y: 4, side: "h" },
    { navn: "Spjeld i lokket", x: 74, y: 19, side: "h" },
    { navn: "Lokk, stål", x: 8, y: 17, side: "v" },
    { navn: "Trommel, pulverlakkert stål", x: 7, y: 42, side: "v" },
    { navn: "Spjeld nede", x: 72, y: 57.5, side: "h" },
    { navn: "Tre ben i ask", x: 10, y: 80, side: "v" },
    { navn: "Stålring", x: 89, y: 87, side: "h" },
  ],
} as const;

export const materialene = {
  tittel: "Stål, støpejern og ask.",
  tekst: "Få deler, og alle kan byttes. Målene og prisen er ikke satt ennå.",
  spesifikasjoner: [
    { navn: "Trommel og lokk", verdi: "Pulverlakkert stål" },
    { navn: "Rist", verdi: "Støpejern" },
    { navn: "Ben og håndtak", verdi: "Ask" },
    { navn: "Spjeld", verdi: "Børstet stål, to stykker" },
    { navn: "Diameter", verdi: null },
    { navn: "Høyde", verdi: null },
    { navn: "Vekt", verdi: null },
    { navn: "Pris", verdi: null },
  ],
  bildetekst: "Håndtaket i ask sitter på to stolper av børstet stål.",
};

export const kvelden = {
  tittel: "Der kvelden blir lang.",
  bilder: [
    { bilde: "hytte", tekst: "Hytteterrasse i furuskogen, september. Laks og grønnsaker." },
    { bilde: "svaberg", tekst: "Svaberg på sørlandskysten, blåtimen." },
    { bilde: "vinter", tekst: "Utenfor hytta, januar. Spjeldene på halv." },
  ],
} as const;

export const bestill = {
  tittel: "Bli med fra første glør.",
  ingress: "Glød er ikke i salg ennå. Legg igjen navn og e-post, så sier vi fra når den kan bestilles. Det er ikke bindende.",
  felt: {
    navn: "Navn",
    epost: "E-post",
    postnummer: "Postnummer (valgfritt)",
    melding: "Noe vi bør vite? (valgfritt)",
    samtykke: "Ja, lagre navnet og e-posten min, og send meg én e-post når Glød kan bestilles.",
  },
  knapp: "Send forhåndsbestilling",
  sender: "Sender …",
  ferdig: "Takk! Vi sier fra når Glød kan bestilles.",
  ferdigDemo: "Takk! Dette er en demo, så skjemaet er bare lagret i din nettleser. Ingenting er sendt.",
  feil: "Noe gikk galt. Prøv igjen om litt.",
};

export const sporsmal = {
  tittel: "Siste glør.",
  liste: [
    { sporsmal: "Når kan jeg kjøpe Glød?", svar: "PLASSHOLDER: Dato er ikke satt. De som forhåndsbestiller, får vite det først." },
    { sporsmal: "Hva koster den?", svar: "PLASSHOLDER: Prisen er ikke satt." },
    { sporsmal: "Er forhåndsbestillingen bindende?", svar: "Nei. Du betaler ingenting og kan la være å kjøpe." },
    { sporsmal: "Hva skjer med e-posten min?", svar: "I denne demoen lagres skjemaet bare i din nettleser. PLASSHOLDER: Personvernerklæring skrives før lansering." },
    { sporsmal: "Kan den stå ute om vinteren?", svar: "PLASSHOLDER: Må testes før vi lover noe." },
  ],
};

export const bunn = {
  demo: "Glød er et demomerke, laget for å vise et nettsidekonsept. Produktet finnes ikke. Mål, priser og datoer er plassholdere, og bildene er laget med KI.",
};
