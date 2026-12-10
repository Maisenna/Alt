import type { Level, SensorType } from "./types.ts";

const LEVEL_LABEL: Record<Level, string> = { NONE: "Ingen", INFO: "Info", WARNING: "Advarsel", ALERT: "Alarm" };
const SENSOR_LABEL: Record<SensorType, string> = {
  remote_id: "Remote ID",
  rf_droneid: "DJI DroneID",
  rf_spectrum: "Radiospekter",
  vision: "Kamera",
  acoustic: "Mikrofon",
  radar: "Radar",
};

export function levelLabel(l: Level) {
  return LEVEL_LABEL[l];
}

export function sensorLabel(s: string) {
  return SENSOR_LABEL[s as SensorType] ?? s;
}

/** Sekunder som m:ss. */
export function mmss(t: number) {
  const s = Math.max(0, Math.floor(t));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Meter med norsk tallformat: «980 m» eller «1,5 km». */
export function distance(m: number) {
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1).replace(".", ",")} km`;
}

/**
 * Fusjonsmotoren (Python) skriver begrunnelser på engelsk. Her oversettes de til bokmål.
 * Ukjente tekster vises som de er, så ingenting forsvinner.
 */
export function reasonNo(r: string): string {
  const fixed: Record<string, string> = {
    "cooperative drone inside protected zone": "Drone med Remote ID er inne i sikringssonen",
    "drone declares emergency nearby": "Dronen melder nødsituasjon i nærheten",
    "cooperative drone without position fix (pilot position only)": "Drone med ID, men uten egen posisjon",
    "camera detection": "Kameraet ser en drone",
    "acoustic detection (corroborating sensor only)": "Mikrofonen hører noe som ligner en drone (bare støttesensor)",
  };
  if (fixed[r]) return fixed[r];
  let m = r.match(/^cooperative drone (\d+) m from site$/);
  if (m) return `Drone med Remote ID ${distance(Number(m[1]))} fra anlegget`;
  m = r.match(/^camera track sustained >= (\d+) s$/);
  if (m) return `Kameraet har fulgt dronen i minst ${m[1]} sekunder`;
  m = r.match(/^independent sensors agree: (.+)$/);
  if (m) return `Uavhengige sensorer er enige: ${m[1].split(", ").map(sensorLabel).join(", ").toLowerCase()}`;
  return r;
}
