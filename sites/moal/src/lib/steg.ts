// Steg-filmen styres av rullingen som fem stopp med låste overganger mellom, som hos referansen.
// Alle verdier er andel (0–1) av seksjonens høyde, regnet fra toppen av seksjonen.
// Ett rulletrinn inne i en overgang spiller resten av den av seg selv (se autoSegment i rulling.ts).

export type Segment = { fra: number; til: number; varighet: number };

/** Overganger: steg 1 → 2, 2 → 3, inntektsbuen vokser, rammen krymper og kortet kommer inn. Varighet i sekunder. */
export const SEGMENTER: Segment[] = [
  { fra: 0.005, til: 0.2, varighet: 1.5 },
  { fra: 0.205, til: 0.45, varighet: 2.25 },
  { fra: 0.455, til: 0.725, varighet: 2.5 },
  { fra: 0.725, til: 0.905, varighet: 1.25 },
];

/** Der hvert steg tar over (midt i overgangen dit) og der det slutter. */
export const STEG_SPENN: [number, number][] = [
  [0, 0.1],
  [0.1, 0.33],
  [0.33, 0.905],
];

const klem = (v: number) => Math.min(1, Math.max(0, v));

export function segmentFremdrift(f: number, s: Segment): number {
  return klem((f - s.fra) / (s.til - s.fra));
}

export type Tilstand = {
  /** Aktivt steg (0, 1 eller 2) */
  aktiv: number;
  /** Hvor fulle stegpillene er */
  piller: [number, number, number];
  /** Hvor langt den aktive filmen er spolt */
  film: number;
  /** Inntektsbuen (0 = første punkt, 1 = siste) */
  bue: number;
  /** Siste overgang: rammen krymper og kortet kommer */
  slutt: number;
};

export function stegTilstand(f: number): Tilstand {
  const x = klem(f);
  const aktiv = x < STEG_SPENN[1][0] ? 0 : x < STEG_SPENN[2][0] ? 1 : 2;
  const [a, b] = STEG_SPENN[aktiv];
  const [s1, s2, s3, s4] = SEGMENTER;
  const tredje = klem((x - s3.fra) / (s4.til - s3.fra));
  return {
    aktiv,
    piller: [segmentFremdrift(x, s1), segmentFremdrift(x, s2), tredje],
    film: klem((x - a) / (b - a)),
    bue: segmentFremdrift(x, s3),
    slutt: segmentFremdrift(x, s4),
  };
}
