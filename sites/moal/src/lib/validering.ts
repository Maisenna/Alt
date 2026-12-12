// Validering av venteliste-skjemaet. Brukes både i nettleseren og i API-ruten.

export type Venteliste = { epost: string; rolle: "guide" | "investor" };
export type Resultat = { ok: true; data: Venteliste } | { ok: false; feil: string; felt: "epost" | "rolle" | "samtykke" };

const EPOST = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validerVenteliste(input: unknown): Resultat {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const epost = typeof o.epost === "string" ? o.epost.trim().toLowerCase() : "";
  if (!epost || epost.length > 254 || !EPOST.test(epost)) return { ok: false, feil: "Enter a valid email address.", felt: "epost" };
  const rolle = o.rolle === "investor" ? "investor" : o.rolle === "guide" ? "guide" : null;
  if (!rolle) return { ok: false, feil: "Choose how you want to use moal.", felt: "rolle" };
  if (o.samtykke !== true) return { ok: false, feil: "Please confirm that we may email you.", felt: "samtykke" };
  return { ok: true, data: { epost, rolle } };
}
