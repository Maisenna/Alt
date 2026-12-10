/**
 * Mottak fra anleggsserveren (dronedetect/cloud/uplink.py): kontroll og maskering før lagring.
 *
 * POST /api/ingest
 * Authorization: Bearer dd_live_...   (nøkkelen; bare SHA-256 av den lagres)
 * { "v": 1, "sent_at": unix-sekunder,
 *   "site"?:  { name, warning_radius_m, pilot_precision_m, zone: [[n,e]...], sensors: [{id,type,pos,heading_deg,fov_deg}] },
 *   "state"?: { t: unix-sekunder, tracks: Track[], health: [{id,type,online,last_seen_age_s}] },
 *   "alerts": [{ uid, t, track_id, level, reasons, track? }] }
 *
 * Posisjoner er [nord, øst] i meter fra anleggets sentrum. Nettsiden maskerer på nytt uansett hva
 * anleggsserveren sender: pilotposisjon rundes til rutenettet og operatør-ID fjernes, unntatt for ALARM.
 */
import type { Level, NE, SensorType, Track } from "./types.ts";

export const MAX_BODY_BYTES = 512 * 1024;
export const MAX_TRACKS = 200;
export const MAX_ALERTS = 100;
export const MAX_SENSORS = 100;
export const MIN_PILOT_PRECISION_M = 500;
export const MAX_COORD_M = 50_000;

const LEVELS: Level[] = ["INFO", "WARNING", "ALERT"];
const SENSOR_TYPES: SensorType[] = ["remote_id", "rf_droneid", "rf_spectrum", "vision", "acoustic", "radar"];

export type SiteGeometry = {
  name: string;
  warning_radius_m: number;
  pilot_precision_m: number;
  zone: NE[];
  sensors: { id: string; type: SensorType; pos: NE; heading_deg: number | null; fov_deg: number | null }[];
};
export type Health = { id: string; type: SensorType; online: boolean; last_seen_age_s: number | null };
export type LiveFrame = { t: number; tracks: Track[]; health: Health[] };
export type IngestAlert = { uid: string; t: number; track_id: number; level: Level; reasons: string[]; track: Track | null };
export type IngestPayload = { site: SiteGeometry | null; state: LiveFrame | null; alerts: IngestAlert[] };

class Bad extends Error {}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown, what: string, lo = -Infinity, hi = Infinity): number => {
  if (typeof v !== "number" || !Number.isFinite(v) || v < lo || v > hi) throw new Bad(`${what}: ugyldig tall`);
  return v;
};
const optNum = (v: unknown, what: string, lo?: number, hi?: number) => (v == null ? null : num(v, what, lo, hi));
const str = (v: unknown, what: string, max: number): string => {
  if (typeof v !== "string" || v.length > max) throw new Bad(`${what}: ugyldig tekst`);
  return v;
};
const optStr = (v: unknown, what: string, max: number) => (v == null ? null : str(v, what, max));
const arr = (v: unknown, what: string, max: number): unknown[] => {
  if (!Array.isArray(v) || v.length > max) throw new Bad(`${what}: ugyldig liste`);
  return v;
};
const ne = (v: unknown, what: string): NE => {
  const a = arr(v, what, 2);
  if (a.length !== 2) throw new Bad(`${what}: ugyldig posisjon`);
  return [num(a[0], what, -MAX_COORD_M, MAX_COORD_M), num(a[1], what, -MAX_COORD_M, MAX_COORD_M)];
};
const sensorType = (v: unknown, what: string): SensorType => {
  if (!SENSOR_TYPES.includes(v as SensorType)) throw new Bad(`${what}: ukjent sensortype`);
  return v as SensorType;
};
const level = (v: unknown, what: string): Level => {
  if (!LEVELS.includes(v as Level)) throw new Bad(`${what}: ukjent nivå`);
  return v as Level;
};
const reasons = (v: unknown, what: string) => arr(v, what, 20).map((r, i) => str(r, `${what}[${i}]`, 300));

function track(v: unknown, what: string): Track {
  if (!isObj(v)) throw new Bad(`${what}: ugyldig spor`);
  const pilot = v.pilot == null ? null : isObj(v.pilot) ? v.pilot : null;
  if (v.pilot != null && !pilot) throw new Bad(`${what}.pilot: ugyldig`);
  return {
    id: num(v.id, `${what}.id`, 0, 2 ** 31 - 1),
    level: level(v.level, `${what}.level`),
    reasons: reasons(v.reasons, `${what}.reasons`),
    drone_id: optStr(v.drone_id, `${what}.drone_id`, 64),
    model: optStr(v.model, `${what}.model`, 64),
    sensors: arr(v.sensors ?? [], `${what}.sensors`, 10).map((s, i) => sensorType(s, `${what}.sensors[${i}]`)),
    operator_id: optStr(v.operator_id, `${what}.operator_id`, 64),
    emergency: v.emergency === true,
    pos: v.pos == null ? null : ne(v.pos, `${what}.pos`),
    alt_m: optNum(v.alt_m, `${what}.alt_m`, -1000, 20_000),
    speed_ms: optNum(v.speed_ms, `${what}.speed_ms`, 0, 1000),
    pilot: pilot ? { pos: ne(pilot.pos, `${what}.pilot.pos`), precision_m: num(pilot.precision_m, `${what}.pilot.precision_m`, 0, 100_000) } : null,
    bearings: arr(v.bearings ?? [], `${what}.bearings`, 20).map((b, i) => {
      if (!isObj(b)) throw new Bad(`${what}.bearings[${i}]: ugyldig`);
      return { sensor_id: str(b.sensor_id, `${what}.bearings[${i}].sensor_id`, 64), deg: num(b.deg, `${what}.bearings[${i}].deg`, -360, 720) };
    }),
  };
}

function site(v: unknown): SiteGeometry {
  if (!isObj(v)) throw new Bad("site: ugyldig");
  return {
    name: str(v.name, "site.name", 120),
    warning_radius_m: num(v.warning_radius_m, "site.warning_radius_m", 1, MAX_COORD_M),
    pilot_precision_m: num(v.pilot_precision_m, "site.pilot_precision_m", 0, 100_000),
    zone: arr(v.zone, "site.zone", 200).map((p, i) => ne(p, `site.zone[${i}]`)),
    sensors: arr(v.sensors, "site.sensors", MAX_SENSORS).map((s, i) => {
      if (!isObj(s)) throw new Bad(`site.sensors[${i}]: ugyldig`);
      return {
        id: str(s.id, `site.sensors[${i}].id`, 64),
        type: sensorType(s.type, `site.sensors[${i}].type`),
        pos: ne(s.pos, `site.sensors[${i}].pos`),
        heading_deg: optNum(s.heading_deg, `site.sensors[${i}].heading_deg`, -360, 720),
        fov_deg: optNum(s.fov_deg, `site.sensors[${i}].fov_deg`, 0, 360),
      };
    }),
  };
}

function state(v: unknown): LiveFrame {
  if (!isObj(v)) throw new Bad("state: ugyldig");
  return {
    t: num(v.t, "state.t", 0),
    tracks: arr(v.tracks, "state.tracks", MAX_TRACKS).map((x, i) => track(x, `state.tracks[${i}]`)),
    health: arr(v.health ?? [], "state.health", MAX_SENSORS).map((h, i) => {
      if (!isObj(h)) throw new Bad(`state.health[${i}]: ugyldig`);
      return {
        id: str(h.id, `state.health[${i}].id`, 64),
        type: sensorType(h.type, `state.health[${i}].type`),
        online: h.online === true,
        last_seen_age_s: optNum(h.last_seen_age_s, `state.health[${i}].last_seen_age_s`, 0),
      };
    }),
  };
}

/** Kontrollerer hele meldingen. Kaster ikke: returnerer en feilmelding i stedet. */
export function parseIngest(raw: unknown): { ok: true; value: IngestPayload } | { ok: false; error: string } {
  try {
    if (!isObj(raw)) throw new Bad("meldingen må være et JSON-objekt");
    if (raw.v !== 1) throw new Bad("ukjent versjon (v må være 1)");
    const alerts = arr(raw.alerts ?? [], "alerts", MAX_ALERTS).map((a, i): IngestAlert => {
      if (!isObj(a)) throw new Bad(`alerts[${i}]: ugyldig`);
      const uid = str(a.uid, `alerts[${i}].uid`, 80);
      if (!uid) throw new Bad(`alerts[${i}].uid: tom`);
      return {
        uid,
        t: num(a.t, `alerts[${i}].t`, 0),
        track_id: num(a.track_id, `alerts[${i}].track_id`, 0, 2 ** 31 - 1),
        level: level(a.level, `alerts[${i}].level`),
        reasons: reasons(a.reasons, `alerts[${i}].reasons`),
        track: a.track == null ? null : track(a.track, `alerts[${i}].track`),
      };
    });
    return { ok: true, value: { site: raw.site == null ? null : site(raw.site), state: raw.state == null ? null : state(raw.state), alerts } };
  } catch (e) {
    if (e instanceof Bad) return { ok: false, error: e.message };
    throw e;
  }
}

/** Personvern: pilotposisjon grovt og ingen operatør-ID, med mindre sporet er ALARM. */
export function maskTrack(tr: Track, precisionM: number): Track {
  if (tr.level === "ALERT") return tr;
  const p = Math.max(MIN_PILOT_PRECISION_M, precisionM);
  const round = (x: number) => Math.round(x / p) * p;
  return {
    ...tr,
    operator_id: null,
    pilot: tr.pilot ? { pos: [round(tr.pilot.pos[0]), round(tr.pilot.pos[1])], precision_m: Math.max(p, tr.pilot.precision_m) } : null,
  };
}

/** Maskerer alle spor i meldingen før den lagres. */
export function maskPayload(p: IngestPayload, precisionM = MIN_PILOT_PRECISION_M): IngestPayload {
  const prec = Math.max(precisionM, p.site?.pilot_precision_m ?? 0);
  return {
    site: p.site,
    state: p.state ? { ...p.state, tracks: p.state.tracks.map((t) => maskTrack(t, prec)) } : null,
    alerts: p.alerts.map((a) => ({ ...a, track: a.track ? maskTrack(a.track, prec) : null })),
  };
}
