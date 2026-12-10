"use client";

import { useEffect, useRef, useState } from "react";
import { IllustrationTag } from "./Picture";

/**
 * Stille videoløkke fra Higgsfield. Spilles ikke av med «redusert bevegelse»: da vises stillbildet.
 * Vakten kan pause den (WCAG 2.2.2).
 */
export function HeroVideo({ label }: { label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduced(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (reduced) {
      v.pause();
      return;
    }
    v.play().catch(() => setPlaying(false));
  }, [reduced]);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => undefined);
    else v.pause();
  };

  return (
    <figure className="video-band">
      <video
        ref={ref}
        className="video-band-media"
        muted
        loop
        playsInline
        preload="metadata"
        poster="/bilder/hero-stadion-1600.webp"
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        <source src="/video/hero-stadion.webm" type="video/webm" />
        <source src="/video/hero-stadion.mp4" type="video/mp4" />
      </video>
      <figcaption className="video-band-cap">
        <IllustrationTag />
        {!reduced && (
          <button type="button" className="pill-btn video-toggle" onClick={toggle} aria-pressed={!playing}>
            {playing ? "Pause video" : "Spill av video"}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
