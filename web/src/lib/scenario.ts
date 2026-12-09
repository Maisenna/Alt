import { LEVELS } from "./replay.ts";
import type { Scenario } from "./types.ts";

/** Sjekker at scenariofila har formen dashbordet forventer. Returnerer en liste med feil (tom = gyldig). */
export function validateScenario(s: Scenario): string[] {
  const errors: string[] = [];
  if (s.version !== 1) errors.push(`ukjent versjon ${s.version}`);
  if (s.frames.length !== s.duration_s + 1) errors.push("ett bilde per sekund fra 0 til duration_s mangler");
  s.frames.forEach((f, i) => {
    if (f.t !== i) errors.push(`bilde ${i} har t=${f.t}`);
    for (const tr of f.tracks) {
      if (!LEVELS.includes(tr.level)) errors.push(`t=${f.t}: ukjent nivå ${tr.level}`);
      if (tr.level === "NONE") errors.push(`t=${f.t}: spor ${tr.id} med nivå NONE skal ikke vises`);
      if (!tr.pos && tr.bearings.length === 0 && tr.sensors.every((x) => x !== "acoustic"))
        errors.push(`t=${f.t}: spor ${tr.id} har verken posisjon, peiling eller mikrofon`);
    }
  });
  for (const a of s.alerts) {
    if (a.level !== "WARNING" && a.level !== "ALERT") errors.push(`varsel med nivå ${a.level}`);
    if (a.t < 0 || a.t > s.duration_s) errors.push(`varsel utenfor tidslinjen: ${a.t}`);
  }
  if (s.site.zone.length < 3) errors.push("sikringssonen må ha minst tre hjørner");
  return errors;
}

/**
 * Personvernregelen (docs/THREAT_MODEL.md): pilotposisjon grovt og operatør-ID skjult, unntatt ved alarm.
 * Returnerer alle brudd i scenariofila. Dashbordet viser bare det som står i fila, så tom liste = regelen holdes.
 */
export function privacyViolations(s: Scenario): string[] {
  const out: string[] = [];
  for (const f of s.frames) {
    for (const tr of f.tracks) {
      if (tr.level === "ALERT") continue;
      if (tr.operator_id) out.push(`t=${f.t}: spor ${tr.id} viser operatør-ID uten alarm`);
      if (tr.pilot && tr.pilot.precision_m < s.site.pilot_precision_m)
        out.push(`t=${f.t}: spor ${tr.id} viser nøyaktig pilotposisjon uten alarm`);
    }
  }
  return out;
}
