// Filmen følger rullingen ved å spille fram til målet, ikke ved å søke hvert bilde.
// Et søk tømmer dekoderen og er det tyngste på siden; avspilling er billig.
// Søk brukes bare ved store hopp og når målet ligger bak (en film kan ikke spille baklengs).

export type FilmValg =
  | { handling: "spill"; fart: number }
  | { handling: "pause" }
  | { handling: "sok"; tid: number }
  | { handling: "ingen" };

/** Hvor langt bak (s film) vi tåler før vi søker bakover. */
export const BAK_GRENSE = 0.12;
/** Hvor langt foran (s film) målet kan ligge før et søk er raskere enn å spille. */
export const FRAM_GRENSE = 1.2;
/** Filmen tar igjen avstanden på omtrent denne tiden (s). */
const INNHENTING = 0.15;
const MAKS_FART = 6;
const MIN_FART = 0.5;

export function folgFilm(naa: number, mal: number, spiller: boolean): FilmValg {
  const diff = mal - naa;
  if (diff < -BAK_GRENSE || diff > FRAM_GRENSE) return { handling: "sok", tid: mal };
  if (diff > 1 / 48) {
    return { handling: "spill", fart: Math.min(MAKS_FART, Math.max(MIN_FART, diff / INNHENTING)) };
  }
  return spiller ? { handling: "pause" } : { handling: "ingen" };
}

/** Utfører valget på et videoelement. Endrer farten bare når den endres merkbart. */
export function styrFilm(v: HTMLVideoElement, mal: number): void {
  if (v.readyState < 1 || !Number.isFinite(v.duration)) return;
  const valg = folgFilm(v.currentTime, mal, !v.paused);
  if (valg.handling === "sok") {
    if (!v.paused) v.pause();
    if (!v.seeking) v.currentTime = valg.tid;
  } else if (valg.handling === "spill") {
    if (Math.abs(v.playbackRate - valg.fart) > valg.fart * 0.15) v.playbackRate = valg.fart;
    if (v.paused) v.play().catch(() => {});
  } else if (valg.handling === "pause") {
    v.pause();
  }
}
