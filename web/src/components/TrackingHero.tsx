"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";

/**
 * Forsiden: stadionvideoen i full bredde, overskriften i himmelen og en sporingsramme som leter,
 * finner og låser seg på en drone, slik kameraets AI gjør. Videoen og dronen er illustrasjoner.
 * Med «redusert bevegelse» står rammen låst og videoen viser stillbildet.
 */
export function TrackingHero() {
  const ref = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [reduced, setReduced] = useState(true);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // Stopper løkka når heroen er utenfor skjermen eller fanen er skjult.
  useEffect(() => {
    const el = ref.current;
    const v = video.current;
    if (!el || !v) return;
    if (reduced) {
      v.pause();
      el.dataset.live = "false";
      return;
    }
    let visible = true;
    const sync = () => {
      const on = visible && !document.hidden;
      el.dataset.live = on ? "true" : "false";
      if (on && v.dataset.userPaused !== "true") v.play().catch(() => undefined);
      else v.pause();
    };
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      sync();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [reduced]);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      v.dataset.userPaused = "false";
      v.play().catch(() => undefined);
    } else {
      v.dataset.userPaused = "true";
      v.pause();
    }
  };

  return (
    <section ref={ref} className="th" data-live="false" aria-labelledby="th-title">
      <div className="th-visual">
        <video
          ref={video}
          className="th-media"
          muted
          loop
          playsInline
          preload="metadata"
          poster="/bilder/hero-stadion-1600.webp"
          aria-hidden="true"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
        >
          <source src="/video/hero-stadion.webm" type="video/webm" />
          <source src="/video/hero-stadion.mp4" type="video/mp4" />
        </video>

        <div className="th-target" aria-hidden="true">
          <div className="th-bob">
            <svg className="th-drone" viewBox="0 0 48 18" width="48" height="18">
              <ellipse cx="7" cy="4" rx="7" ry="1.6" />
              <ellipse cx="41" cy="4" rx="7" ry="1.6" />
              <rect x="6" y="4" width="1.6" height="4" />
              <rect x="40.4" y="4" width="1.6" height="4" />
              <path d="M6 8h36l-6 3H12z" />
              <rect x="17" y="7" width="14" height="7" rx="3" />
              <circle cx="24" cy="15.5" r="2" />
            </svg>
            <div className="th-box brackets">
              <span className="th-label">
                <span className="th-shape" /> Drone · advarsel
              </span>
            </div>
          </div>
        </div>

        <div className="th-foot">
          <p className="mono-cap">Eksempelstadion · illustrasjon laget med AI</p>
          {!reduced && (
            <button type="button" className="th-pause mono-cap" onClick={toggle} aria-label={playing ? "Pause videoen" : "Spill av videoen"}>
              {playing ? "Pause" : "Spill av"}
            </button>
          )}
        </div>
      </div>
        <div className="container th-copy">
          <h1 id="th-title" className="th-title">
            Vit når en drone nærmer seg.
          </h1>
          <p className="th-lede">
            droned samler Remote ID, DJI DroneID, kamera og mikrofon i ett kart. Vakten får advarsel tidlig og alarm når det
            gjelder. Systemet oppdager og varsler. Det stopper aldri dronen selv.
          </p>
          <div className="th-actions">
            <Button href="/dashbord">Se demoen</Button>
            <Button href="/#dekning" variant="secondary">
              Hva den ser
            </Button>
          </div>
        </div>

    </section>
  );
}
