"use client";

import { useEffect, useRef } from "react";
import { startGlod } from "./glod-motor";

/**
 * «GLØD» med glør i bokstavene. Teksten er en vanlig <h1>, fylt med et stillbilde av glør (CSS).
 * Når WebGL2 og video virker, og leseren ikke har slått på redusert bevegelse,
 * legges et lerret over med levende glør og blåsebelgen.
 */
export function Ordmerke({ tekst, hint }: { tekst: string; hint: string }) {
  const boks = useRef<HTMLDivElement>(null);
  const lerret = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = boks.current;
    const canvas = lerret.current;
    if (!el || !canvas) return;
    const redusert = matchMedia("(prefers-reduced-motion: reduce)");
    let motor: ReturnType<typeof startGlod> = null;
    const vurder = () => {
      if (redusert.matches) {
        motor?.stopp();
        motor = null;
      } else if (!motor) {
        motor = startGlod(el, canvas, document.querySelector<HTMLElement>("[data-glormaler]"));
      }
    };
    // Glørne startes først når siden er lastet og nettleseren har tid, så de ikke forsinker første visning.
    let ventId = 0;
    let lastet = false;
    const start = () => {
      lastet = true;
      vurder();
      redusert.addEventListener("change", vurder);
    };
    const naarLedig = () => {
      ventId = typeof requestIdleCallback === "function" ? requestIdleCallback(start, { timeout: 1500 }) : window.setTimeout(start, 200);
    };
    if (document.readyState === "complete") naarLedig();
    else addEventListener("load", naarLedig, { once: true });
    return () => {
      removeEventListener("load", naarLedig);
      if (typeof cancelIdleCallback === "function") cancelIdleCallback(ventId);
      clearTimeout(ventId);
      if (lastet) redusert.removeEventListener("change", vurder);
      motor?.stopp();
    };
  }, []);

  return (
    <div ref={boks} className="ordmerke">
      <h1 className="ordmerke-tekst">{tekst}</h1>
      <canvas ref={lerret} className="ordmerke-lerret" aria-hidden="true" />
      <p className="ordmerke-hint">
        <span className="hint-mus">{hint}: før pekeren over bokstavene.</span>
        <span className="hint-trykk">{hint}: trykk eller dra over bokstavene.</span>
      </p>
    </div>
  );
}
