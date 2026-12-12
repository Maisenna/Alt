"use client";
import { useEffect, useState } from "react";
import { laster } from "@/content/side";
import { Merke } from "./Ikon";
import { Flimmer } from "./Flimmer";
import { redusertBevegelse, startRulling, stoppRulling } from "./rulling";
import { useRedusert } from "./useRedusert";

// Lasteskjerm som hos referansen: ikon i midten, tekst til venstre, ordmerke til høyre, prosent nederst.
// Teller til 100 når skrift og hero-plakat er lastet (minst 2.4 s, som referansen), flimrer teksten ut og åpner seg fra midten.
const MIN_TID = 2400;

export function Laster() {
  const [prosent, setProsent] = useState(0);
  const [fase, setFase] = useState<"laster" | "ut" | "ferdig" | "borte">("laster");
  const redusert = useRedusert();

  useEffect(() => {
    startRulling();
    if (redusertBevegelse()) {
      document.documentElement.classList.add("er-klar");
      return;
    }
    stoppRulling(true);
    window.scrollTo(0, 0);
    const start = performance.now();
    let klar = false;
    const plakat = new Image();
    plakat.src = window.innerWidth < 768 ? "/video/hero-plakat-854.avif" : "/video/hero-plakat.avif";
    Promise.all([document.fonts?.ready ?? Promise.resolve(), plakat.decode().catch(() => undefined)]).then(() => {
      klar = true;
    });
    let raf = 0;
    const tikk = () => {
      const t = Math.min(1, (performance.now() - start) / MIN_TID);
      const mal = klar ? t : Math.min(t, 0.85);
      setProsent(Math.round(mal * 100));
      if (klar && t >= 1) {
        setFase("ut");
        return;
      }
      raf = requestAnimationFrame(tikk);
    };
    raf = requestAnimationFrame(tikk);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (fase === "ut") {
      const t1 = setTimeout(() => {
        setFase("ferdig");
        document.documentElement.classList.add("er-klar");
        window.dispatchEvent(new Event("moal:klar"));
        stoppRulling(false);
      }, 450);
      return () => clearTimeout(t1);
    }
    if (fase === "ferdig") {
      const t2 = setTimeout(() => setFase("borte"), 1200);
      return () => clearTimeout(t2);
    }
  }, [fase]);

  if (redusert || fase === "borte") return null;
  return (
    <div className={`laster${fase === "ferdig" ? " er-ferdig" : ""}`} aria-hidden="true">
      <p className="laster__tekst">
        <Flimmer tekst={laster.linje1} pa={fase === "laster"} spredning={0.45} />
        <br />
        <Flimmer tekst={laster.linje2} pa={fase === "laster"} spredning={0.45} forsinkelse={0.12} />
      </p>
      <span className="laster__ikon">
        <span style={{ width: "42%", aspectRatio: "1", display: "block" }}>
          <Merke />
        </span>
      </span>
      <p className="laster__ord">moal</p>
      <span className="laster__prosent">{prosent}%</span>
    </div>
  );
}
