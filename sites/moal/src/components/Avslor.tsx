"use client";
import { useEffect, useRef } from "react";
import { SplitText } from "gsap/SplitText";
import { gsap } from "gsap";

// Linje-, ord- eller tegnavsløring når teksten kommer inn i bildet (CSS-animasjon, som referansen).
type Props = {
  children: React.ReactNode;
  som?: "h1" | "h2" | "h3" | "p" | "div" | "span";
  type?: "linjer" | "ord" | "tegn";
  modus?: "clip" | "fade" | "blur";
  className?: string;
  forsinkelse?: number;
  id?: string;
  /** Vent til lasteskjermen er ferdig før avsløringen kan starte. */
  etterLaster?: boolean;
};

export function Avslor({ children, som: Tag = "div", type = "linjer", modus = "clip", className, forsinkelse = 0, id, etterLaster = false }: Props) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    gsap.registerPlugin(SplitText);
    const typer = type === "linjer" ? "lines" : type === "ord" ? "words" : "chars,words";
    const split = SplitText.create(el, {
      type: typer,
      linesClass: type === "linjer" ? "del" : undefined,
      wordsClass: type === "ord" ? "del" : undefined,
      charsClass: type === "tegn" ? "del" : undefined,
      mask: type === "linjer" ? "lines" : undefined,
      // Overskrifter får aria-label (tillatt der); i vanlig tekst leses de delte bitene som de er
      aria: /^H[1-6]$/.test(el.tagName) ? "auto" : "none",
      autoSplit: type === "linjer",
      onSplit(self) {
        const deler = type === "linjer" ? self.lines : type === "ord" ? self.words : self.chars;
        deler.forEach((d, i) => (d as HTMLElement).style.setProperty("--i", String(i)));
        self.masks?.forEach((m) => (m as HTMLElement).classList.add("linje-maske"));
      },
    });
    const obs = new IntersectionObserver(
      (e) => {
        if (e[0]?.isIntersecting) {
          el.classList.add("er-inne");
          obs.disconnect();
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    const start = () => obs.observe(el);
    const html = document.documentElement;
    if (!etterLaster || html.classList.contains("er-klar")) start();
    else window.addEventListener("moal:klar", start, { once: true });
    return () => {
      window.removeEventListener("moal:klar", start);
      obs.disconnect();
      split.revert();
    };
  }, [type, etterLaster]);
  return (
    <Tag
      ref={ref as never}
      id={id}
      className={className}
      data-avslor={modus}
      data-avslor-type={type}
      style={forsinkelse ? ({ "--forsinkelse": `${forsinkelse}s` } as React.CSSProperties) : undefined}
    >
      {children}
    </Tag>
  );
}
