// Tidsplan for pikselsveipene: når personen i hero løses opp, når steg 1 sveipes inn,
// og når et nytt steg tar over etter forrige i steg-filmen. Alt er rene tall, så det kan testes.

const klem = (v: number) => Math.min(1, Math.max(0, v));
const spenn = (v: number, a: number, b: number) => klem((v - a) / (b - a));

export type HeroFaser = {
  /** Teksten og ordmerket tones ut (0 = synlig, 1 = borte) */
  tekst: number;
  /** Personen løses opp bakfra og fram etter dybde (0 = hel, 1 = borte) */
  ut: number;
  /** Første bilde i steg 1 sveipes inn i samme lerret (0 = ingenting, 1 = helt) */
  steg1: number;
};

/** p = fremdrift gjennom hero (0 øverst, 1 der steg-filmen festes). */
export function heroFaser(p: number): HeroFaser {
  return {
    tekst: spenn(p, 0.04, 0.22),
    ut: spenn(p, 0.46, 0.84),
    steg1: spenn(p, 0.76, 0.99),
  };
}

export type StegSveip = {
  /** Filmen som ligger under (forrige steg til sveipet er ferdig) */
  under: number;
  /** Steget som sveipes inn, eller -1 når ingen overgang pågår */
  inn: number;
  /** Hvor langt sveipet er kommet (0–1) */
  s: number;
};

/** Halv bredde på sveipevinduet rundt hver stegegrense, som andel av seksjonen. */
export const SVEIP_HALV = 0.04;

/**
 * grenser = der hvert steg etter det første tar over (andel av seksjonen), i stigende rekkefølge.
 * Mens sveipet pågår ligger forrige film under og den nye tegnes oppå med pikselbåndet.
 */
export function stegSveip(x: number, grenser: number[]): StegSveip {
  for (let k = 0; k < grenser.length; k++) {
    const g = grenser[k];
    const s = spenn(x, g - SVEIP_HALV, g + SVEIP_HALV);
    if (s > 0 && s < 1) return { under: k, inn: k + 1, s };
  }
  let under = 0;
  grenser.forEach((g, k) => {
    if (x >= g + SVEIP_HALV) under = k + 1;
  });
  return { under, inn: -1, s: 0 };
}
