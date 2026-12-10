"use client";

import { useEffect, useRef, useState } from "react";
import { contactSources } from "@/content/contacts";
import { distance, levelLabel, mmss, reasonNo, sensorLabel } from "@/lib/format";
import { advance, alertsUntil, countByLevel, distanceFromCentre, frameAt, highestLevel, nextAlertAfter, sortTracks } from "@/lib/replay";
import type { Scenario, Track } from "@/lib/types";
import { MapView } from "./MapView";

const SPEEDS = [1, 4, 16];
const VIEWS = [
  { key: "oversikt", label: "Oversikt", radius: 2000 },
  { key: "naer", label: "Nær", radius: 600 },
];

export function Dashboard({ scenario }: { scenario: Scenario }) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(4);
  const [view, setView] = useState(VIEWS[0]);
  const last = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const step = (now: number) => {
      const dt = last.current == null ? 0 : (now - last.current) / 1000;
      last.current = now;
      setT((prev) => {
        const next = advance(prev, dt, speed, scenario.duration_s);
        if (next >= scenario.duration_s) setPlaying(false);
        return next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      last.current = null;
    };
  }, [playing, speed, scenario.duration_s]);

  const f = frameAt(scenario, t);
  const counts = countByLevel(f);
  const top = highestLevel(f);
  const tracks = sortTracks(f);
  const log = alertsUntil(scenario, t);
  const next = nextAlertAfter(scenario, t);
  const topTrack = tracks.find((x) => x.level === top);

  return (
    <div className="dash">
      <div className="container">
        <div className="dash-head">
          <div>
            <p className="eyebrow muted">Demo · avspilling av et ferdig scenario</p>
            <h1>Kampdag på {scenario.site.name.toLowerCase()}</h1>
            <p className="dash-note">
              Alt du ser er laget av de ekte delene i systemet: Remote ID-mottakeren, kameramodellen og mikrofonmodellen, kjørt på
              ekte opptak, og fusjonsmotoren som bestemmer nivået. Flyrutene og når hver kontakt dukker opp er satt opp for demoen.
            </p>
          </div>
          <div className="dash-status" aria-label="Aktive kontakter per nivå">
            <span className="badge badge-ALERT">Alarm {counts.ALERT}</span>
            <span className="badge badge-WARNING">Advarsel {counts.WARNING}</span>
            <span className="badge badge-INFO">Info {counts.INFO}</span>
          </div>
        </div>

        <div className={`banner banner-${top}`} role="status" aria-live="polite">
          {top === "ALERT" || top === "WARNING" ? (
            <span>
              <strong>{levelLabel(top)}:</strong> {topTrack ? reasonNo(topTrack.reasons[0] ?? "") : ""}
            </span>
          ) : (
            <span>Ingen advarsler akkurat nå.</span>
          )}
        </div>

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
            <MapView
              scenario={scenario}
              t={t}
              radius={view.radius}
              title={`Kart ved ${mmss(t)}: ${f.tracks.length} aktive kontakter. Detaljene står i listen over aktive kontakter.`}
            />
            <div className="map-legend">
              <span>Firkant: sensor</span>
              <span>Grå flate: sikringssonen</span>
              <span>Stiplet ring: {distance(scenario.site.warning_radius_m)} varslingsgrense</span>
              <span>Stor stiplet sirkel: omtrentlig pilotposisjon</span>
              <span>Grønn vifte: kameraets synsfelt</span>
            </div>
            <div className="player">
              <button className="pill-btn is-primary" onClick={() => (t >= scenario.duration_s ? (setT(0), setPlaying(true)) : setPlaying(!playing))}>
                {playing ? "Pause" : t >= scenario.duration_s ? "Spill av på nytt" : "Spill av"}
              </button>
              <span className="player-time" aria-live="off">
                {mmss(t)} / {mmss(scenario.duration_s)}
              </span>
              <label className="sr-only" htmlFor="tid">
                Tid i scenariet
              </label>
              <input
                id="tid"
                type="range"
                min={0}
                max={scenario.duration_s}
                step={1}
                value={Math.floor(t)}
                onChange={(e) => setT(Number(e.target.value))}
              />
              <div className="seg" role="group" aria-label="Fart">
                {SPEEDS.map((s) => (
                  <button key={s} aria-pressed={speed === s} onClick={() => setSpeed(s)}>
                    {s}×
                  </button>
                ))}
              </div>
              <button className="pill-btn" disabled={!next} onClick={() => next && setT(Math.ceil(next.t))}>
                Neste varsel →
              </button>
            </div>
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
                <span className="t-small muted">{log.length}</span>
              </div>
              <div className="panel-body">
                {log.length === 0 ? (
                  <p className="empty">Ingen varsler ennå.</p>
                ) : (
                  <ul className="log">
                    {log.map((a, i) => (
                      <li key={`${a.t}-${a.track_id}-${i}`}>
                        <span className="log-time">{mmss(a.t)}</span>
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

        <section className="panel" style={{ marginTop: 16 }} aria-labelledby="kilde-tittel">
          <div className="panel-head">
            <h2 id="kilde-tittel">Hvor dataene i demoen kommer fra</h2>
          </div>
          <div className="panel-body">
            <ul className="source-list">
              {contactSources(scenario).map((c) => (
                <li key={c.key}>
                  <span className="source-key" aria-hidden="true">{c.key}</span>
                  <strong>{c.title}.</strong> {c.text}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}

export function TrackItem({ tr }: { tr: Track }) {
  const kind = tr.drone_id ? "Remote ID" : tr.sensors.map(sensorLabel).join(" + ");
  return (
    <li>
      <div className="track-top">
        <span className="track-name">
          #{tr.id} · {kind}
        </span>
        <span className={`badge badge-${tr.level}`}>{levelLabel(tr.level)}</span>
      </div>
      <dl className="track-meta">
        {tr.drone_id && (
          <>
            <dt>ID</dt>
            <dd>{tr.drone_id}</dd>
          </>
        )}
        {tr.pos && (
          <>
            <dt>Avstand</dt>
            <dd>{distance(distanceFromCentre(tr.pos))}</dd>
          </>
        )}
        {tr.alt_m != null && (
          <>
            <dt>Høyde</dt>
            <dd>{Math.round(tr.alt_m)} m</dd>
          </>
        )}
        {tr.speed_ms != null && (
          <>
            <dt>Fart</dt>
            <dd>{Math.round(tr.speed_ms)} m/s</dd>
          </>
        )}
        {tr.bearings.length > 0 && (
          <>
            <dt>Retning</dt>
            <dd>{Math.round(tr.bearings[0].deg)}°</dd>
          </>
        )}
        {tr.pilot && (
          <>
            <dt>Pilot</dt>
            <dd>{tr.pilot.precision_m > 0 ? `omtrentlig (±${tr.pilot.precision_m} m)` : "nøyaktig posisjon"}</dd>
          </>
        )}
        {tr.operator_id && (
          <>
            <dt>Operatør</dt>
            <dd>{tr.operator_id}</dd>
          </>
        )}
      </dl>
      <ul className="track-reasons">
        {tr.reasons.map((r) => (
          <li key={r}>{reasonNo(r)}</li>
        ))}
      </ul>
    </li>
  );
}
