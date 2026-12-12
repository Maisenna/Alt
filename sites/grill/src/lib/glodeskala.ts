// Ren logikk for glødeskalaen: hvilken farge og temperatur et tall mellom 0 og 1 svarer til,
// og hvor markøren i menyen står når du ruller. Ingen DOM her, så alt kan testes med node --test.

/** Omtrentlige glødetemperaturer per trinn (svart, mørk rød, kirsebærrød, oransje, gul, hvit). */
export const GRADER = [400, 600, 800, 1000, 1100, 1300] as const;
export const ANTALL_TRINN = GRADER.length;

export type Avlesning = { trinn: number; grader: number; synlig: boolean };

/**
 * Leser av skalaen. v = 0 er midt i det svarte feltet, v = 1 midt i det hvite.
 * Temperaturen rundes til nærmeste 50 °C. Under ca. 550 °C gløder ikke kull synlig.
 */
export function avles(v: number): Avlesning {
  const p = klem(v, 0, 1) * (ANTALL_TRINN - 1);
  const i = Math.min(Math.floor(p), ANTALL_TRINN - 2);
  const grader = GRADER[i] + (GRADER[i + 1] - GRADER[i]) * (p - i);
  return { trinn: Math.round(p), grader: Math.round(grader / 50) * 50, synlig: grader >= 550 };
}

/** Plassering på skalaen (0–1) for et trinn med brøk, der 0 er midt i første felt og 1 midt i siste. */
export function plassering(p: number): number {
  return (klem(p, 0, ANTALL_TRINN - 1) + 0.5) / ANTALL_TRINN;
}

export type Seksjon = { topp: number; hoyde: number; trinn: number | "avkjoling" };

/**
 * Hvor varm siden er der leseren er. Returnerer et trinn med brøk (0–5).
 * Vanlige seksjoner varmes fra sitt trinn mot neste mens du ruller gjennom dem.
 * Avkjølingsseksjonen går fra hvit tilbake til svart.
 */
export function fremdrift(seksjoner: readonly Seksjon[], y: number): number {
  if (seksjoner.length === 0) return 0;
  let aktiv = seksjoner[0];
  for (const s of seksjoner) if (s.topp <= y) aktiv = s;
  const brok = aktiv.hoyde > 0 ? klem((y - aktiv.topp) / aktiv.hoyde, 0, 1) : 0;
  const maks = ANTALL_TRINN - 1;
  if (aktiv.trinn === "avkjoling") return maks * (1 - brok);
  return klem(aktiv.trinn + (aktiv.trinn < maks ? brok : 0), 0, maks);
}

export function klem(x: number, min: number, maks: number): number {
  return Math.min(maks, Math.max(min, Number.isFinite(x) ? x : min));
}
