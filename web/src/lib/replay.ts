import type { Alert, Frame, Level, NE, Scenario } from "./types.ts";

export const LEVELS: Level[] = ["NONE", "INFO", "WARNING", "ALERT"];

/** Tilstanden ved tid t: siste bilde som ikke er nyere enn t. */
export function frameAt(s: Scenario, t: number): Frame {
  const i = Math.min(s.frames.length - 1, Math.max(0, Math.floor(t)));
  return s.frames[i];
}

/** Sporet en drone har fløyet de siste `n` sekundene, eldst først. Bare spor med posisjon. */
export function trailFor(s: Scenario, trackId: number, t: number, n = 40): NE[] {
  const end = Math.min(s.frames.length - 1, Math.max(0, Math.floor(t)));
  const out: NE[] = [];
  for (let i = Math.max(0, end - n); i <= end; i++) {
    const tr = s.frames[i].tracks.find((x) => x.id === trackId);
    if (tr?.pos) out.push(tr.pos);
  }
  return out;
}

/** Varsler fram til og med t, nyeste først. */
export function alertsUntil(s: Scenario, t: number): Alert[] {
  return s.alerts.filter((a) => a.t <= t).sort((a, b) => b.t - a.t);
}

/** Første varsel etter t, for «Hopp til neste varsel». */
export function nextAlertAfter(s: Scenario, t: number): Alert | null {
  return s.alerts.filter((a) => a.t > t + 1e-9).sort((a, b) => a.t - b.t)[0] ?? null;
}

/** Antall aktive spor per nivå i et bilde. */
export function countByLevel(f: Frame): Record<Level, number> {
  const c: Record<Level, number> = { NONE: 0, INFO: 0, WARNING: 0, ALERT: 0 };
  for (const tr of f.tracks) c[tr.level] += 1;
  return c;
}

/** Høyeste nivå i et bilde. */
export function highestLevel(f: Frame): Level {
  return f.tracks.reduce<Level>((m, tr) => (LEVELS.indexOf(tr.level) > LEVELS.indexOf(m) ? tr.level : m), "NONE");
}

/** Spor sortert for listen: høyest nivå først, så lavest id. */
export function sortTracks(f: Frame) {
  return [...f.tracks].sort((a, b) => LEVELS.indexOf(b.level) - LEVELS.indexOf(a.level) || a.id - b.id);
}

/** Neste tid i avspillingen. Stopper ved slutten. */
export function advance(t: number, dtSeconds: number, speed: number, duration: number) {
  return Math.min(duration, t + dtSeconds * speed);
}

/** Kartgeometri: [nord, øst] i meter til SVG-koordinater (x = øst, y = −nord). */
export function toSvg([n, e]: NE): [number, number] {
  return [e, -n];
}

/** Endepunktet for en peilestråle: grader fra nord med klokka, lengde i meter. */
export function bearingEnd([n, e]: NE, deg: number, length: number): NE {
  const r = (deg * Math.PI) / 180;
  return [n + Math.cos(r) * length, e + Math.sin(r) * length];
}

/** Avstand fra anleggets sentrum i meter. */
export function distanceFromCentre([n, e]: NE) {
  return Math.hypot(n, e);
}
