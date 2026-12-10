/** Live-dashbordet: fra rader i Supabase til det formatet kartet og listene allerede bruker. */
import type { Health, LiveFrame, SiteGeometry } from "./ingest.ts";
import type { Alert, Frame, Level, Scenario, Track } from "./types.ts";

/** Uten melding fra anleggsserveren på så lenge vises «ingen kontakt» i stedet for et tomt kart. */
export const STALE_AFTER_S = 30;
/** Antall siste tilstander som holdes i nettleseren (til sporhalene i kartet). */
export const HISTORY = 60;

export type LiveStateRow = { site_id: string; updated_at: string; geometry: SiteGeometry | null; frame: { t: number | null; tracks: Track[] }; health: Health[] };
export type AlertRow = { uid: string; t: string; track_id: number; level: Level; reasons: string[] };

export type Connection = "venter" | "live" | "ingen-kontakt";

/** «live» hvis anleggsserveren har sendt noe de siste STALE_AFTER_S sekundene. */
export function connection(updatedAt: string | null, nowMs: number): Connection {
  if (!updatedAt) return "venter";
  const age = (nowMs - Date.parse(updatedAt)) / 1000;
  return age <= STALE_AFTER_S ? "live" : "ingen-kontakt";
}

export function frameFromRow(row: LiveStateRow): LiveFrame | null {
  if (row.frame?.t == null) return null;
  return { t: row.frame.t, tracks: row.frame.tracks ?? [], health: row.health ?? [] };
}

/** Legger til en ny tilstand i historikken. Samme tid to ganger erstatter den forrige. */
export function pushFrame(history: LiveFrame[], f: LiveFrame, max = HISTORY): LiveFrame[] {
  const prev = history[history.length - 1];
  if (prev && f.t < prev.t) return history;
  const base = prev && prev.t === f.t ? history.slice(0, -1) : history;
  return [...base, f].slice(-max);
}

/**
 * Bygger et Scenario av live-historikken, så kart og lister kan gjenbrukes. Tiden i scenariet er
 * indeksen i historikken; siste tilstand er «nå».
 */
export function liveScenario(geo: SiteGeometry, history: LiveFrame[], alerts: AlertRow[]): Scenario {
  const frames: Frame[] = history.length ? history.map((f, i) => ({ t: i, tracks: f.tracks })) : [{ t: 0, tracks: [] }];
  const start = history[0]?.t ?? 0;
  return {
    version: 1,
    generated_by: "live",
    site: { name: geo.name, warning_radius_m: geo.warning_radius_m, pilot_precision_m: geo.pilot_precision_m, zone: geo.zone, sensors: geo.sensors },
    duration_s: frames.length - 1,
    contacts: {},
    alerts: alerts.map((a): Alert => ({ t: Date.parse(a.t) / 1000 - start, track_id: a.track_id, level: a.level, reasons: a.reasons })),
    frames,
  };
}

/** Klokkeslett i norsk format, for varselloggen. */
export function clock(iso: string | number): string {
  const d = typeof iso === "number" ? new Date(iso * 1000) : new Date(iso);
  return d.toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/Oslo" });
}

/** Sensorer som ikke har meldt seg, til advarselen øverst. */
export function offlineSensors(health: Health[]): Health[] {
  return health.filter((h) => !h.online);
}
