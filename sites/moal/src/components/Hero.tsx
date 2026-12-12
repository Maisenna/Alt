"use client";
import { useEffect, useRef } from "react";
import { hero } from "@/content/side";
import { Avslor } from "./Avslor";
import { Info } from "./Ikon";
import { Knapp } from "./Knapp";
import { autoSegment, redusertBevegelse, startRulling } from "./rulling";
import type { HeroScene } from "./hero-scene";
import { heroFaser } from "@/lib/sveip";

// Hero (2.5 skjermer, festet): WebGL-scene med personen og kortskyen, aksjebånd, tekst og ordmerke.
// Uten WebGL eller med redusert bevegelse vises stillbildet.
export function Hero() {
  const seksjon = useRef<HTMLElement>(null);
  const lerret = useRef<HTMLCanvasElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (redusertBevegelse()) return;
    const { gsap, ScrollTrigger } = startRulling();
    const v = video.current!;
    let scene: HeroScene | null = null;
    let avbrutt = false;
    const aapning = { a: 0 };
    let tween: gsap.core.Tween | null = null;

    v.src = window.innerWidth < 768 ? "/video/hero-854.mp4" : "/video/hero.mp4";
    v.load();
    v.play().then(() => v.pause()).catch(() => undefined);

    import("./hero-scene").then(({ lagHeroScene }) => {
      if (avbrutt || !lerret.current) return;
      scene = lagHeroScene(lerret.current, v);
      if (!scene) return;
      seksjon.current?.classList.add("har-scene");
      const apne = () => {
        tween = gsap.to(aapning, { a: 1, duration: 1.6, ease: "power2.inOut", onUpdate: () => scene?.settAapning(aapning.a) });
      };
      if (document.documentElement.classList.contains("er-klar")) apne();
      else window.addEventListener("moal:klar", apne, { once: true });
    });

    let mal = 0;
    const st = ScrollTrigger.create({
      trigger: seksjon.current,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (s) => {
        scene?.settFremdrift(s.progress);
        mal = s.progress;
        // Tekst, ordmerke og linje tones ut med uskarphet før personen løses opp
        seksjon.current?.style.setProperty("--hero-ut", heroFaser(s.progress).tekst.toFixed(3));
      },
    });
    // Ett rulletrinn forbi 10 % av hero spiller overgangen til steg-filmen av seg selv (2,5 s).
    // Den ender der steg-filmen festes (steg-seksjonen ligger én skjerm inn over hero).
    const auto = autoSegment(seksjon.current!, window.innerWidth >= 992 ? "top+=10% top" : "top+=5% top", "bottom bottom", 2.5);
    // Spol filmen etter rullingen, uten å stable opp søk
    let raf = 0;
    const spol = () => {
      if (v.readyState >= 1 && !v.seeking && Number.isFinite(v.duration)) {
        // Filmen kjører inn til endelig utsnitt på første halvdel, så står den (dybdekartet er fra 60 %)
        const t = Math.min(1, mal / 0.5) * v.duration * 0.6;
        if (Math.abs(v.currentTime - t) > 1 / 30) v.currentTime = t;
      }
      raf = requestAnimationFrame(spol);
    };
    raf = requestAnimationFrame(spol);

    return () => {
      avbrutt = true;
      cancelAnimationFrame(raf);
      st.kill();
      auto.kill();
      tween?.kill();
      scene?.stopp();
    };
  }, []);

  return (
    <section ref={seksjon} id="top" className="hero" data-theme="dark" aria-label="Introduction">
      <div className="hero__fest">
        <picture>
          <source media="(max-width: 767px)" srcSet="/video/hero-plakat-854.avif" type="image/avif" />
          <img className="hero__still" src="/video/hero-plakat.avif" alt="" fetchPriority="high" width={1280} height={720} />
        </picture>
        <canvas ref={lerret} className="hero__lerret" aria-hidden="true" />
        <video ref={video} muted playsInline preload="auto" aria-hidden="true" tabIndex={-1} style={{ display: "none" }} />
        <svg className="hero__linje" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <line x1="0" y1="100" x2="100" y2="0" stroke="rgba(241,242,243,0.7)" strokeWidth="1.2" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="hero__fade" />
        <div className="hero__band" aria-hidden="true">
          <div className="hero__band-spor">
            {[0, 1].map((k) => (
              <div className="hero__band-rad" key={k}>
                {hero.pillene.map((p, i) => (
                  <span className="pille" key={p} style={{ "--i": i } as React.CSSProperties}>
                    {p}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="hero__tekst">
          <Avslor som="h1" className="t-h4" modus="fade" etterLaster>
            {hero.tittel}
          </Avslor>
          <div className="hero__brodtekst">
            <Avslor som="p" modus="fade" etterLaster forsinkelse={0.25}>
              {hero.tekst}
            </Avslor>
            <span className="pille">
              <Info />
              {hero.info}
            </span>
          </div>
        </div>
        <div className="hero__bunn">
          <p className="hero__ordmerke" aria-hidden="true">
            {hero.ordmerke}
          </p>
          <Knapp tekst={hero.knapp} storrelse="xl" venteliste />
        </div>
      </div>
    </section>
  );
}
