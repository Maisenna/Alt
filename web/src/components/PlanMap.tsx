import { bearingEnd, frameAt, toSvg, trailFor } from "@/lib/replay";
import { distance, levelLabel } from "@/lib/format";
import type { NE, Scenario, Sensor, Track } from "@/lib/types";

type Props = { scenario: Scenario; t: number; radius: number; title: string; widthPx?: number };

const pt = (p: NE) => toSvg(p).map((v) => v.toFixed(1)).join(",");

/**
 * Planskisse av anlegget i meter (nord opp). Ingen kartfliser: dashbordet virker uten nett og viser ikke et
 * ekte sted. Teksten i sporlisten ved siden av er det tilgjengelige alternativet til kartet.
 */
export function PlanMap({ scenario, t, radius: R, title, widthPx }: Props) {
  const f = frameAt(scenario, t);
  const site = scenario.site;
  // Tekst rundt 12 px på skjermen når bredden er kjent (målt i nettleseren), ellers et fast forhold.
  const fs = widthPx ? (12 * 2 * R) / widthPx : R * 0.034;
  const cam = site.sensors.find((s) => s.type === "vision");
  const mic = site.sensors.find((s) => s.type === "acoustic");

  return (
    <svg className="map" viewBox={`${-R} ${-R} ${2 * R} ${2 * R}`} role="img" aria-label={title}>
      {[site.warning_radius_m, site.warning_radius_m / 2].map((r) =>
        r < R ? (
          <g key={r}>
            <circle className="map-ring" cx={0} cy={0} r={r} />
            <text className="map-ring-label" x={r * 0.71 + fs * 0.4} y={-r * 0.71} style={{ fontSize: fs }}>
              {distance(r)}
            </text>
          </g>
        ) : null,
      )}

      {cam && cam.heading_deg != null && cam.fov_deg != null && (
        <path
          className="map-fov"
          d={`M${pt(cam.pos)} L${pt(bearingEnd(cam.pos, cam.heading_deg - cam.fov_deg / 2, R * 0.95))} L${pt(
            bearingEnd(cam.pos, cam.heading_deg + cam.fov_deg / 2, R * 0.95),
          )} Z`}
        />
      )}

      <polygon className="map-zone" points={site.zone.map(pt).join(" ")} />
      <text className="map-label" x={0} y={-fs * 0.2} textAnchor="middle" style={{ fontSize: fs * 0.8 }}>
        {R < 1000 ? "Sikringssone" : ""}
      </text>

      {site.sensors.map((s) => {
        const [x, y] = toSvg(s.pos);
        return (
          <rect key={s.id} className="map-sensor" x={x - fs * 0.3} y={y - fs * 0.3} width={fs * 0.6} height={fs * 0.6}>
            <title>{`Sensor ${s.id}`}</title>
          </rect>
        );
      })}

      {f.tracks.map((tr) => (
        <TrackMark key={tr.id} tr={tr} trail={trailFor(scenario, tr.id, t)} R={R} fs={fs} sensors={site.sensors} micPos={mic?.pos} />
      ))}

      <text className="map-label" x={-R + fs} y={-R + fs * 1.6} style={{ fontSize: fs }}>
        N ↑
      </text>
    </svg>
  );
}

function TrackMark({ tr, trail, R, fs, sensors, micPos }: { tr: Track; trail: NE[]; R: number; fs: number; sensors: Sensor[]; micPos?: NE }) {
  const cls = `lvl-${tr.level}`;
  const label = `#${tr.id} ${levelLabel(tr.level)}`;
  return (
    <g className={cls}>
      {tr.pilot && tr.pilot.precision_m > 0 && (
        <circle className="map-pilot" cx={toSvg(tr.pilot.pos)[0]} cy={toSvg(tr.pilot.pos)[1]} r={tr.pilot.precision_m}>
          <title>{`Pilot for #${tr.id}, omtrentlig (±${tr.pilot.precision_m} m)`}</title>
        </circle>
      )}
      {tr.pilot && tr.pilot.precision_m === 0 && (
        <>
          {tr.pos && <line className="map-link" x1={toSvg(tr.pilot.pos)[0]} y1={toSvg(tr.pilot.pos)[1]} x2={toSvg(tr.pos)[0]} y2={toSvg(tr.pos)[1]} />}
          <rect x={toSvg(tr.pilot.pos)[0] - fs * 0.35} y={toSvg(tr.pilot.pos)[1] - fs * 0.35} width={fs * 0.7} height={fs * 0.7}>
            <title>{`Pilot for #${tr.id}, nøyaktig (vises bare ved alarm)`}</title>
          </rect>
          <text x={toSvg(tr.pilot.pos)[0] + fs * 0.6} y={toSvg(tr.pilot.pos)[1] + fs * 0.35} style={{ fontSize: fs * 0.85 }}>
            Pilot
          </text>
        </>
      )}

      {trail.length > 1 && <polyline className="map-trail" points={trail.map(pt).join(" ")} />}

      {tr.pos && (
        <>
          <circle className="map-drone-ring" cx={toSvg(tr.pos)[0]} cy={toSvg(tr.pos)[1]} r={fs * 0.55} />
          <circle cx={toSvg(tr.pos)[0]} cy={toSvg(tr.pos)[1]} r={fs * 0.28} />
          <text x={toSvg(tr.pos)[0] + fs * 0.8} y={toSvg(tr.pos)[1] - fs * 0.5} style={{ fontSize: fs }}>
            {label}
          </text>
        </>
      )}

      {!tr.pos &&
        tr.bearings.map((b) => {
          const from: NE = sensors.find((x) => x.id === b.sensor_id)?.pos ?? [0, 0];
          const end = bearingEnd(from, b.deg, R * 0.9);
          const mid = bearingEnd(from, b.deg, R * 0.55);
          return (
            <g key={b.sensor_id}>
              <line className="map-ray" x1={toSvg(from)[0]} y1={toSvg(from)[1]} x2={toSvg(end)[0]} y2={toSvg(end)[1]} />
              <text x={toSvg(mid)[0] + fs * 0.5} y={toSvg(mid)[1]} style={{ fontSize: fs }}>
                {label} (retning)
              </text>
            </g>
          );
        })}

      {!tr.pos && tr.bearings.length === 0 && micPos && (
        <>
          <circle className="map-pilot" cx={toSvg(micPos)[0]} cy={toSvg(micPos)[1]} r={R * 0.12} />
          <text x={toSvg(micPos)[0] + R * 0.12 + fs * 0.3} y={toSvg(micPos)[1]} style={{ fontSize: fs }}>
            {label} (lyd)
          </text>
        </>
      )}
    </g>
  );
}
