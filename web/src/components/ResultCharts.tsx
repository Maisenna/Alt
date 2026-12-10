"use client";

import { useEffect, useRef, useState } from "react";
import { CHOSEN_CONF, CLASS_SCORES, TEST_FRAMES, THRESHOLD_CURVE } from "@/content/charts";
import { argmax, decimal, linearScale } from "@/lib/charts";

const H = 240;
const M = { top: 16, right: 16, bottom: 40, left: 40 };

function useWidth<T extends HTMLElement>(fallback: number) {
  const ref = useRef<T>(null);
  const [w, setW] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

function ThresholdChart() {
  const [ref, w] = useWidth<HTMLDivElement>(520);
  const chosen = argmax(THRESHOLD_CURVE.map((p) => p.f1));
  const [active, setActive] = useState<number | null>(null);
  const x = linearScale([0, 0.9], [M.left, w - M.right]);
  const y = linearScale([0, 1], [H - M.bottom, M.top]);
  const path = THRESHOLD_CURVE.map((p, i) => `${i ? "L" : "M"}${x(p.conf).toFixed(1)},${y(p.f1).toFixed(1)}`).join("");
  const shown = active ?? chosen;
  const p = THRESHOLD_CURVE[shown];
  const xTicks = [0, 0.3, 0.6, 0.9];
  const yTicks = [0, 0.5, 1];

  function pick(clientX: number, rect: DOMRect) {
    const px = ((clientX - rect.left) / rect.width) * w;
    let best = 0;
    THRESHOLD_CURVE.forEach((q, i) => {
      if (Math.abs(x(q.conf) - px) < Math.abs(x(THRESHOLD_CURVE[best].conf) - px)) best = i;
    });
    setActive(best);
  }

  function onKey(e: React.KeyboardEvent) {
    const n = THRESHOLD_CURVE.length;
    if (e.key === "ArrowRight") setActive(Math.min(n - 1, shown + 1));
    else if (e.key === "ArrowLeft") setActive(Math.max(0, shown - 1));
    else return;
    e.preventDefault();
  }

  const tipLeft = Math.min(Math.max(x(p.conf), 70), w - 70);

  return (
    <div className="chart" ref={ref}>
      <div className="chart-plot">
        <svg
          width={w}
          height={H}
          viewBox={`0 0 ${w} ${H}`}
          role="img"
          aria-label={`Linje: drone-F1 på valideringsdata for terskler fra 0,05 til 0,9. Høyest ved ${decimal(CHOSEN_CONF, 2)}, F1 ${decimal(THRESHOLD_CURVE[chosen].f1)}. Valgt punkt: terskel ${decimal(p.conf, 2)}, F1 ${decimal(p.f1)}. Bruk piltastene for å flytte.`}
          tabIndex={0}
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
          onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
          onPointerLeave={() => setActive(null)}
        >
          {yTicks.map((t) => (
            <g key={t}>
              <line className="chart-grid" x1={M.left} x2={w - M.right} y1={y(t)} y2={y(t)} />
              <text className="chart-tick" x={M.left - 8} y={y(t) + 4} textAnchor="end">
                {decimal(t, 1)}
              </text>
            </g>
          ))}
          {xTicks.map((t) => (
            <text key={t} className="chart-tick" x={x(t)} y={H - M.bottom + 18} textAnchor="middle">
              {decimal(t, 1)}
            </text>
          ))}
          <text className="chart-tick" x={(M.left + w - M.right) / 2} y={H - 4} textAnchor="middle">
            Terskel for drone
          </text>
          <line className="chart-cross" x1={x(p.conf)} x2={x(p.conf)} y1={M.top} y2={H - M.bottom} />
          <path className="chart-line" d={path} />
          <circle className="chart-dot" cx={x(p.conf)} cy={y(p.f1)} r={5} />
        </svg>
        <div className="chart-tip" style={{ left: tipLeft }} aria-hidden="true">
          <strong>F1 {decimal(p.f1)}</strong>
          <span>terskel {decimal(p.conf, 2)}{shown === chosen ? " · valgt" : ""}</span>
        </div>
      </div>
    </div>
  );
}

function ClassBars() {
  const [active, setActive] = useState<string | null>(null);
  return (
    <ul className="bars">
      {CLASS_SCORES.map((c) => (
        <li
          key={c.key}
          className={c.key === "drone" ? "bar-row is-main" : "bar-row"}
          tabIndex={0}
          onPointerEnter={() => setActive(c.key)}
          onPointerLeave={() => setActive(null)}
          onFocus={() => setActive(c.key)}
          onBlur={() => setActive(null)}
        >
          <span className="bar-name">{c.label}</span>
          <span className="bar-track">
            <span className="bar-fill" style={{ width: `${c.f1 * 100}%` }} />
          </span>
          <span className="bar-val">{decimal(c.f1)}</span>
          {active === c.key && (
            <span className="bar-tip">
              Presisjon {decimal(c.precision)} · treffrate {decimal(c.recall)}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

export function ResultCharts() {
  return (
    <div className="charts">
      <figure className="chart-card">
        <figcaption>
          <h3>Drone-F1 på valideringsdata, per terskel</h3>
          <p className="chart-note">
            Vi valgte terskelen med høyest F1 ({decimal(CHOSEN_CONF, 2)}) før vi så på testdataene. Kilde:
            docs/results/end_to_end.json
          </p>
        </figcaption>
        <ThresholdChart />
        <details className="chart-table">
          <summary>Vis som tabell</summary>
          <table>
            <thead>
              <tr>
                <th scope="col">Terskel</th>
                <th scope="col">Drone-F1</th>
              </tr>
            </thead>
            <tbody>
              {THRESHOLD_CURVE.map((p) => (
                <tr key={p.conf}>
                  <td>{decimal(p.conf, 2)}</td>
                  <td>{decimal(p.f1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </figure>
      <figure className="chart-card">
        <figcaption>
          <h3>F1 per klasse på testdata, terskel {decimal(CHOSEN_CONF, 2)}</h3>
          <p className="chart-note">
            {TEST_FRAMES} bilder fra videoer modellen ikke har sett (Halmstad). F1 går fra 0 til 1.
          </p>
        </figcaption>
        <ClassBars />
        <details className="chart-table">
          <summary>Vis som tabell</summary>
          <table>
            <thead>
              <tr>
                <th scope="col">Klasse</th>
                <th scope="col">F1</th>
                <th scope="col">Presisjon</th>
                <th scope="col">Treffrate</th>
              </tr>
            </thead>
            <tbody>
              {CLASS_SCORES.map((c) => (
                <tr key={c.key}>
                  <td>{c.label}</td>
                  <td>{decimal(c.f1)}</td>
                  <td>{decimal(c.precision)}</td>
                  <td>{decimal(c.recall)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </figure>
    </div>
  );
}
