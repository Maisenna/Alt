/**
 * Målte resultater som vises på forsiden. Hvert tall har en kilde i docs/results/ i kodelageret,
 * og src/lib/results.test.ts sjekker at tallene her er like som i de filene.
 */
export type Result = {
  id: string;
  title: string;
  number: string;
  text: string;
  status: "pass" | "part" | "fail";
  statusLabel: string;
  source: string;
};

export const RESULTS: Result[] = [
  {
    id: "rid-decode",
    title: "Remote ID leses riktig",
    number: "500 av 500",
    text: "Tilfeldige Remote ID-meldinger laget med referansebiblioteket opendroneid-core-c. Mottakeren vår leser alle feltene likt, både over Wi-Fi Beacon og Wi-Fi NAN.",
    status: "pass",
    statusLabel: "Bestått",
    source: "tests/test_remoteid_reference.py",
  },
  {
    id: "droneid",
    title: "DJI DroneID leses riktig",
    number: "2 av 2",
    text: "Ekte radioopptak av en DJI Mini 2 og en Mavic Air 2 fra forskningsgruppen bak DroneID-artikkelen (NDSS 2023). Serienummer og posisjoner er nøyaktig de samme som fasiten deres.",
    status: "pass",
    statusLabel: "Bestått",
    source: "tests/test_droneid_groundtruth.py",
  },
  {
    id: "rid-latency",
    title: "Alarm når en Remote ID-drone flyr inn",
    number: "≤ 4 s",
    text: "24 simulerte flyginger fra åtte retninger. Uten tapte meldinger kom alarmen samme sekund som dronen kom inn i sonen. Med 30 % tapte meldinger kom den innen 4 sekunder, og ingen ble oversett. Grensen på 2 og 4 sekunder har vi satt selv. Den er ikke hentet fra en standard.",
    status: "pass",
    statusLabel: "Bestått",
    source: "docs/results/end_to_end.json (A)",
  },
  {
    id: "camera",
    title: "Kameraet finner droner",
    number: "16 av 29",
    text: "Ekte dronevideoer på rundt 10 sekunder som modellen aldri har sett (Halmstad-datasettet). Kameraet ga advarsel i 28 av 29 og alarm i 16 før klippet var slutt. 1 av 42 videoer med fugl, fly eller helikopter ga varsel: et fly ga feilaktig alarm. Terskelen er valgt på egne valideringsdata. F1 på bildenivå er 0,780, like under de publiserte 0,785.",
    status: "part",
    statusLabel: "Må bli bedre",
    source: "docs/results/end_to_end.json (B)",
  },
  {
    id: "mic-detect",
    title: "Mikrofonen hører droner",
    number: "29 av 30",
    text: "Droneklipp i Halmstad-datasettet, testet med femdelt kryssvalidering. Mikrofonen hørte dronen i 29 av 30 klipp.",
    status: "pass",
    statusLabel: "Bestått",
    source: "docs/results/acoustic.json",
  },
  {
    id: "mic-false",
    title: "Falske varsler fra mikrofonen",
    number: "74 per time",
    text: "2,8 timer med vanlige lyder uten droner (ESC-50): regn, støvsuger, motorsag og lignende. Det ga 74 advarsler per time, men 0 alarmer, fordi mikrofonen alene aldri kan gi alarm. Mikrofonen brukes derfor bare som støtte, og bør testes mot lydene på hvert anlegg.",
    status: "part",
    statusLabel: "Bare som støtte",
    source: "docs/results/end_to_end.json (C)",
  },
];
