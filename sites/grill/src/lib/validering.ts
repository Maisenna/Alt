// Validering av forhåndsbestillingen. Brukes både i skjemaet (nettleseren) og i API-ruten (serveren).

export type Forhandsbestilling = {
  navn: string;
  epost: string;
  postnummer: string | null;
  melding: string | null;
};

export type Valideringsresultat =
  | { ok: true; bestilling: Forhandsbestilling }
  | { ok: false; felt: keyof Forhandsbestilling | "samtykke" | "skjema"; feil: string };

const EPOST = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const POSTNUMMER = /^\d{4}$/;

export const MAKS = { navn: 80, epost: 254, melding: 500 } as const;

function tekst(verdi: unknown): string {
  return typeof verdi === "string" ? verdi.trim() : "";
}

export function validerForhandsbestilling(input: unknown): Valideringsresultat {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, felt: "skjema", feil: "Ugyldig skjema." };
  }
  const data = input as Record<string, unknown>;

  const navn = tekst(data.navn).replace(/\s+/g, " ");
  if (navn.length < 2) return { ok: false, felt: "navn", feil: "Skriv inn navnet ditt." };
  if (navn.length > MAKS.navn) return { ok: false, felt: "navn", feil: `Navnet kan ha høyst ${MAKS.navn} tegn.` };

  const epost = tekst(data.epost).toLowerCase();
  if (!EPOST.test(epost) || epost.length > MAKS.epost) {
    return { ok: false, felt: "epost", feil: "Skriv inn en gyldig e-postadresse." };
  }

  const post = tekst(data.postnummer);
  if (post !== "" && !POSTNUMMER.test(post)) {
    return { ok: false, felt: "postnummer", feil: "Postnummeret skal ha fire sifre." };
  }

  const melding = tekst(data.melding);
  if (melding.length > MAKS.melding) {
    return { ok: false, felt: "melding", feil: `Meldingen kan ha høyst ${MAKS.melding} tegn.` };
  }

  if (data.samtykke !== true) {
    return { ok: false, felt: "samtykke", feil: "Kryss av for at vi kan lagre e-posten din." };
  }

  return {
    ok: true,
    bestilling: { navn, epost, postnummer: post || null, melding: melding || null },
  };
}
