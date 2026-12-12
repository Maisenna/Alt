"use client";

import { useEffect, useRef } from "react";
import { avles, fremdrift, plassering, ANTALL_TRINN, type Seksjon } from "@/lib/glodeskala";
import { skala } from "@/content/side";

/** Glødeskalaen i menyen. Markøren viser hvor varm siden er der du leser. */
export function Fremdrift() {
  const rot = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rot.current;
    if (!el) return;
    const tekst = el.querySelector("[data-trinn-navn]");
    let seksjoner: Seksjon[] = [];
    let raf = 0;
    let sist = "";

    const les = () => {
      seksjoner = [...document.querySelectorAll<HTMLElement>("[data-trinn]")].map((s) => {
        const r = s.getBoundingClientRect();
        const t = s.dataset.trinn;
        return { topp: r.top + scrollY, hoyde: r.height, trinn: t === "avkjoling" ? "avkjoling" : Number(t) };
      });
    };
    const oppdater = () => {
      raf = 0;
      const p = fremdrift(seksjoner, scrollY + innerHeight * 0.4);
      el.style.setProperty("--pos", plassering(p).toFixed(4));
      const a = avles(p / (ANTALL_TRINN - 1));
      const ny = a.synlig ? `ca. ${a.grader.toLocaleString("nb-NO")} °C, ${skala[a.trinn].navn.toLowerCase()}` : "kaldt kull";
      if (ny !== sist && tekst) tekst.textContent = sist = ny;
    };
    const plan = () => {
      if (!raf) raf = requestAnimationFrame(oppdater);
    };
    const nyttOppsett = () => {
      les();
      plan();
    };

    nyttOppsett();
    el.dataset.aktiv = "";
    addEventListener("scroll", plan, { passive: true });
    addEventListener("resize", nyttOppsett);
    const ro = new ResizeObserver(nyttOppsett);
    ro.observe(document.body);
    return () => {
      removeEventListener("scroll", plan);
      removeEventListener("resize", nyttOppsett);
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={rot} className="fremdrift">
      <p className="fremdrift-tekst">
        <span className="skjult">Du er her: </span>
        <span data-trinn-navn>kaldt kull</span>
      </p>
      <div className="fremdrift-skala" aria-hidden="true">
        {skala.map((s) => (
          <i key={s.trinn} style={{ background: `var(--g${s.trinn})` }} />
        ))}
        <b className="fremdrift-markor" />
      </div>
    </div>
  );
}
