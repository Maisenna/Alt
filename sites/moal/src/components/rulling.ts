"use client";
// Felles oppsett for glatt rulling (Lenis, samme verdier som referansen: lerp 0.1, smoothWheel)
// og GSAP ScrollTrigger. Kalles fra alle komponenter som trenger rulling; oppsettet skjer bare én gang.
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

let lenis: Lenis | null = null;

export function redusertBevegelse(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function startRulling(): { gsap: typeof gsap; ScrollTrigger: typeof ScrollTrigger; lenis: Lenis | null } {
  gsap.registerPlugin(ScrollTrigger);
  if (!lenis && !redusertBevegelse()) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true, anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis?.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  return { gsap, ScrollTrigger, lenis };
}

export function stoppRulling(stopp: boolean) {
  if (!lenis) return;
  if (stopp) lenis.stop();
  else lenis.start();
}

// Automatiske overganger som hos referansen: når rullingen kommer inn i et segment, spilles resten av segmentet
// av seg selv i fast tempo (lineært, låst), til rett forbi slutten eller rett før starten, etter rulleretningen.
let spiller = false;
export function autoSegment(trigger: Element, start: string, slutt: string, varighet: number) {
  return ScrollTrigger.create({
    trigger,
    start,
    end: slutt,
    onUpdate: (s) => {
      if (spiller || !lenis || s.progress < 0.01 || s.progress > 0.99) return;
      spiller = true;
      const mal = lenis.direction === -1 ? s.start - 1 : s.end + 1;
      lenis.scrollTo(mal, {
        lock: true,
        duration: varighet * (lenis.direction === -1 ? s.progress : 1 - s.progress),
        easing: (t) => t,
        onComplete: () => {
          spiller = false;
        },
      });
    },
  });
}
