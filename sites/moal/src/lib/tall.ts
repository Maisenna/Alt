// Formatering og tellere for tallene på siden. Alle tall på moal er PLASSHOLDER til de er bekreftet.

const kompakt = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const hel = new Intl.NumberFormat("en-US");

/** $12B, $10.7M osv. */
export function dollarKompakt(verdi: number): string {
  return "$" + kompakt.format(verdi);
}

/** ~$96,000 */
export function dollarHel(verdi: number): string {
  return "$" + hel.format(Math.round(verdi));
}

/** Tall mellom fra og til for fremdrift p (0–1), med valgfri avrunding til antall desimaler. */
export function tellMellom(fra: number, til: number, p: number, desimaler = 0): number {
  const t = Math.min(1, Math.max(0, p));
  const f = 10 ** desimaler;
  return Math.round((fra + (til - fra) * t) * f) / f;
}

/** Illustrert årsinntekt for en Guide: følgere × månedspris × 12. Prisen er PLASSHOLDER. */
export function arsinntekt(folgere: number, manedspris: number): number {
  if (!Number.isFinite(folgere) || !Number.isFinite(manedspris) || folgere < 0 || manedspris < 0) return 0;
  return folgere * manedspris * 12;
}

/** Følgere mellom to ytterpunkter, eksponentielt (som en bue som stiger raskere mot slutten). */
export function folgereLangsBue(fra: number, til: number, p: number): number {
  const t = Math.min(1, Math.max(0, p));
  return Math.round(fra * (til / fra) ** t);
}
