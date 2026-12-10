"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { distance, levelLabel, reasonNo, sensorLabel } from "@/lib/format";
import { type AlertRow, clock, connection, frameFromRow, liveScenario, type LiveStateRow, offlineSensors, pushFrame } from "@/lib/live";
import type { LiveFrame } from "@/lib/ingest";
import { countByLevel, highestLevel, sortTracks } from "@/lib/replay";
import { TrackItem } from "./Dashboard";
import { MapView } from "./MapView";

const VIEWS = [
  { key: "oversikt", label: "Oversikt", radius: 2000 },
  { key: "naer", label: "Nær", radius: 600 },
];

export type SiteRow = { id: string; name: string };

type Props = { sb: SupabaseClient; sites: SiteRow[]; onSignOut: () => void };

/** Kunden sitt eget anlegg, live fra Supabase. Les-tilgang styres av RLS. Nytt anlegg = ny, tom visning. */
export function LiveDashboard(props: Props) {
  const [siteId, setSiteId] = useState(props.sites[0].id);
  return <LiveSite key={siteId} {...props} siteId={siteId} setSiteId={setSiteId} />;
}

function LiveSite({ sb, sites, onSignOut, siteId, setSiteId }: Props & { siteId: string; setSiteId: (id: string) => void }) {
  const [row, setRow] = useState<LiveStateRow | null>(null);
  const [history, setHistory] = useState<LiveFrame[]>([]);
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [view, setView] = useState(VIEWS[0]);

  const applyRow = useCallback((r: LiveStateRow) => {
    setRow(r);
    const f = frameFromRow(r);
    if (f) setHistory((h) => pushFrame(h, f));
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [s, a] = await Promise.all([
        sb.from("live_state").select("site_id, updated_at, geometry, frame, health").eq("site_id", siteId).maybeSingle(),
        sb.from("alerts").select("uid, t, track_id, level, reasons").eq("site_id", siteId).order("t", { ascending: false }).limit(100),
      ]);
      if (!alive) return;
      if (s.error || a.error) setLoadError("Fikk ikke hentet data. Prøv å laste siden på nytt.");
      if (s.data) applyRow(s.data as LiveStateRow);
      if (a.data) setAlerts(a.data as AlertRow[]);
    })();
    const ch = sb
      .channel(`site-${siteId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "live_state", filter: `site_id=eq.${siteId}` }, (p) => {
        if (p.new && "site_id" in p.new) applyRow(p.new as LiveStateRow);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "alerts", filter: `site_id=eq.${siteId}` }, (p) => {
        const a = p.new as AlertRow;
        setAlerts((xs) => (xs.some((x) => x.uid === a.uid) ? xs : [a, ...xs].slice(0, 100)));
      })
      .subscribe();
    return () => {
      alive = false;
      sb.removeChannel(ch);
    };
  }, [sb, siteId, applyRow]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(id);
  }, []);

  const conn = connection(row?.updated_at ?? null, now);
  const geo = row?.geometry ?? null;
  const scenario = useMemo(() => (geo ? liveScenario(geo, history, alerts) : null), [geo, history, alerts]);
  const latest = history[history.length - 1] ?? null;
  const frame = latest ? { t: 0, tracks: latest.tracks } : { t: 0, tracks: [] };
  const counts = countByLevel(frame);
  const top = highestLevel(frame);
  const tracks = sortTracks(frame);
  const offline = offlineSensors(row?.health ?? []);
  const siteName = geo?.name ?? sites.find((s) => s.id === siteId)?.name ?? "";

  return (
    <div className="dash">
      <div className="container">
        <div className="dash-head">
          <div>
            <p className="eyebrow muted">
              Live ·{" "}
              {conn === "live" ? `oppdatert ${clock(row!.updated_at)}` : conn === "venter" ? "venter på første melding" : "ingen kontakt"}
            </p>
            <h1>{siteName}</h1>
            <div className="dash-tools">
              {sites.length > 1 && (
                <label>
                  <span className="sr-only">Velg anlegg</span>
                  <select value={siteId} onChange={(e) => setSiteId(e.target.value)}>
                    {sites.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <button className="pill-btn" onClick={onSignOut}>
                Logg ut
              </button>
            </div>
          </div>
          <div className="dash-status" aria-label="Aktive kontakter per nivå">
            <span className="badge badge-ALERT">Alarm {counts.ALERT}</span>
            <span className="badge badge-WARNING">Advarsel {counts.WARNING}</span>
            <span className="badge badge-INFO">Info {counts.INFO}</span>
          </div>
        </div>

        {loadError && (
          <div className="banner banner-WARNING" role="alert">
            {loadError}
          </div>
        )}
        {conn === "ingen-kontakt" && (
          <div className="banner banner-ALERT" role="alert">
            <strong>Ingen kontakt med anleggsserveren</strong> siden {clock(row!.updated_at)}. Kartet under kan være utdatert. Sjekk strøm og
            nett på serveren, og kjør <code>python -m dronedetect.doctor --online</code> der.
          </div>
        )}
        {conn === "venter" && (
          <div className="banner banner-INFO" role="status">
            Anleggsserveren har ikke sendt noe ennå. Når den er satt opp med nøkkelen for dette anlegget, kommer kartet her.
          </div>
        )}
        {conn === "live" && offline.length > 0 && (
          <div className="banner banner-WARNING" role="status">
            <strong>{offline.length === 1 ? "En sensor svarer ikke" : `${offline.length} sensorer svarer ikke`}:</strong>{" "}
            {offline.map((h) => `${h.id} (${sensorLabel(h.type).toLowerCase()})`).join(", ")}. Det betyr ikke at lufta er tom.
          </div>
        )}
        {conn === "live" && (
          <div className={`banner banner-${top}`} role="status" aria-live="polite">
            {top === "ALERT" || top === "WARNING" ? (
              <span>
                <strong>{levelLabel(top)}:</strong> {reasonNo(tracks[0]?.reasons[0] ?? "")}
              </span>
            ) : (
              <span>Ingen advarsler akkurat nå.</span>
            )}
          </div>
        )}

        <div className="dash-grid">
          <section className="panel" aria-labelledby="kart-tittel">
            <div className="panel-head">
              <h2 id="kart-tittel">Kart over anlegget</h2>
              <div className="seg" role="group" aria-label="Utsnitt">
                {VIEWS.map((v) => (
                  <button key={v.key} aria-pressed={view.key === v.key} onClick={() => setView(v)}>
                    {v.label}
                  </button>
                ))}
              </div>
            </div>
            {scenario ? (
              <MapView
                scenario={scenario}
                t={scenario.duration_s}
                radius={view.radius}
                title={`Kart over ${siteName}: ${tracks.length} aktive kontakter. Detaljene står i listen.`}
              />
            ) : (
              <p className="empty">Kartet vises når anleggsserveren har sendt oppsettet sitt.</p>
            )}
            {scenario && (
              <div className="map-legend">
                <span>Firkant: sensor</span>
                <span>Grå flate: sikringssonen</span>
                <span>Stiplet ring: {distance(scenario.site.warning_radius_m)} varslingsgrense</span>
                <span>Stor stiplet sirkel: omtrentlig pilotposisjon</span>
              </div>
            )}
          </section>

          <div style={{ display: "grid", gap: 16 }}>
            <section className="panel" aria-labelledby="spor-tittel">
              <div className="panel-head">
                <h2 id="spor-tittel">Aktive kontakter</h2>
                <span className="t-small muted">{tracks.length}</span>
              </div>
              <div className="panel-body">
                {tracks.length === 0 ? <p className="empty">Ingen droner sett akkurat nå.</p> : <ul className="tracks">{tracks.map((tr) => <TrackItem key={tr.id} tr={tr} />)}</ul>}
              </div>
            </section>

            <section className="panel" aria-labelledby="logg-tittel">
              <div className="panel-head">
                <h2 id="logg-tittel">Varsellogg</h2>
                <span className="t-small muted">siste 30 dager</span>
              </div>
              <div className="panel-body">
                {alerts.length === 0 ? (
                  <p className="empty">Ingen varsler.</p>
                ) : (
                  <ul className="log">
                    {alerts.map((a) => (
                      <li key={a.uid}>
                        <span className="log-time">{clock(a.t)}</span>
                        <span className={`badge badge-${a.level}`}>{levelLabel(a.level)}</span>{" "}
                        <span>
                          #{a.track_id}: {reasonNo(a.reasons[a.reasons.length - 1] ?? "")}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
