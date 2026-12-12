"use client";
import { useEffect, useMemo, useRef, useState } from "react";

// Tekst som tennes tegn for tegn i tilfeldig rekkefølge (referansens «flicker»).
// pa=true tenner, pa=false slukker. Skjermlesere leser hele teksten med en gang.
function tilfeldig(n: number, frø: number) {
  const r: number[] = [];
  let s = frø;
  for (let i = 0; i < n; i++) {
    s = (s * 9301 + 49297) % 233280;
    r.push(s / 233280);
  }
  return r;
}

export function Flimmer({ tekst, pa = true, spredning = 0.5, forsinkelse = 0, className = "", som: Tag = "span" }: {
  tekst: string;
  pa?: boolean;
  spredning?: number;
  forsinkelse?: number;
  className?: string;
  som?: "span" | "h2" | "h3" | "p";
}) {
  const ref = useRef<HTMLElement>(null);
  const [nokkel, setNokkel] = useState(0);
  const forrige = useRef(tekst);
  useEffect(() => {
    if (forrige.current !== tekst) {
      forrige.current = tekst;
      setNokkel((k) => k + 1);
    }
  }, [tekst]);
  const tegn = useMemo(() => Array.from(tekst), [tekst]);
  const tall = useMemo(() => tilfeldig(tegn.length, tekst.length * 31 + 7), [tegn.length, tekst.length]);
  return (
    <Tag ref={ref as never} className={`flimmer ${pa ? "er-pa" : "er-av"} ${className}`} key={nokkel}>
      <span className="sr-only">{tekst}</span>
      <span aria-hidden="true">
        {tekst.split(" ").map((ord, oi, alle) => {
          const start = alle.slice(0, oi).reduce((s, o) => s + o.length + 1, 0);
          return (
            <span key={oi} style={{ display: "inline-block", whiteSpace: "nowrap" }}>
              {Array.from(ord).map((t, i) => (
                <span key={i} className="flimmer__tegn" style={{ "--d": `${forsinkelse + tall[start + i] * spredning}s` } as React.CSSProperties}>
                  {t}
                </span>
              ))}
              {oi < alle.length - 1 ? <span className="flimmer__tegn" style={{ "--d": `${forsinkelse}s` } as React.CSSProperties}> </span> : null}
            </span>
          );
        })}
      </span>
    </Tag>
  );
}
