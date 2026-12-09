import type { Scenario } from "./types.ts";

/** Tidspunkter i scenariet som forsiden viser som stillbilder. */
export function keyMoments(s: Scenario) {
  const firstAlert = (reason: string) => s.alerts.find((a) => a.level === "ALERT" && a.reasons.some((r) => r.startsWith(reason)));
  const zone = firstAlert("cooperative drone inside protected zone");
  const fused = firstAlert("independent sensors agree") ?? firstAlert("camera track sustained");
  return { zoneAlarm: zone ? Math.ceil(zone.t) : null, cameraAlarm: fused ? Math.ceil(fused.t) : null };
}
