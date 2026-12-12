"use client";
import { useEffect, useRef } from "react";
import { tall } from "@/content/side";
import { tellMellom } from "@/lib/tall";
import { redusertBevegelse, startRulling } from "./rulling";

const vis = (r: (typeof tall.rader)[number], v: number) => `${r.prefiks}${v.toFixed(r.desimaler)}${r.suffiks}`;

// Tre tellere som teller fra «fra» til «til» når raden kommer inn. Tallene er PLASSHOLDER.
export function Tall() {
  const rad = useRef<HTMLDivElement>(null);
  const verdier = useRef<(HTMLParagraphElement | null)[]>([]);

  useEffect(() => {
    if (redusertBevegelse()) return;
    const { gsap, ScrollTrigger } = startRulling();
    const skriv = (p: number) =>
      tall.rader.forEach((r, i) => {
        const el = verdier.current[i];
        if (el) el.textContent = vis(r, tellMellom(r.fra, r.til, p, r.desimaler));
      });
    skriv(0);
    const t = { p: 0 };
    const tween = gsap.to(t, { p: 1, duration: 1.8, ease: "expo.out", paused: true, onUpdate: () => skriv(t.p) });
    const st = ScrollTrigger.create({ trigger: rad.current, start: "top 80%", once: true, onEnter: () => tween.play() });
    return () => {
      st.kill();
      tween.kill();
    };
  }, []);

  return (
    <section className="tall" aria-label="moal in numbers (placeholder)">
      <div ref={rad} className="tall__rad">
        {tall.rader.map((r, i) => (
          <div className="tall__celle" key={r.etikett}>
            <p className="tall__etikett">{r.etikett}</p>
            <div>
              <p
                className="tall__verdi"
                ref={(el) => {
                  verdier.current[i] = el;
                }}
              >
                {vis(r, r.til)}
              </p>
              <p className="tall__dato">{tall.dato}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
