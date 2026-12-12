"use client";
import { useEffect, useRef, useState } from "react";
import { inntekt, sporsmal, steg } from "@/content/side";
import { SEGMENTER, stegTilstand } from "@/lib/steg";
import { arsinntekt, dollarHel, folgereLangsBue } from "@/lib/tall";
import { Flimmer } from "./Flimmer";
import { Info, Merke } from "./Ikon";
import { Knapp } from "./Knapp";
import { autoSegment, startRulling } from "./rulling";
import { useRedusert } from "./useRedusert";


// Inntektsgrafikken: en lysende ring som starter rundt rattet i filmen og vokser til en stor bue.
// Punktet flytter seg nedover og mot høyre mens beløpet stiger; flaten under buen fylles opp til punktet.
const myk = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const mellom = (a: number, b: number, t: number) => a + (b - a) * t;
export function ring(w: number, h: number, q: number) {
  const t = myk(q);
  // Sluttbuen er nedre del av en stor sirkel med sentrum over venstre hjørne:
  // den går flatt inn fra venstre kant (52 % ned) og bøyer bratt opp mot toppen.
  const sluttX = 0;
  const sluttY = -h * 1.15;
  const sluttR = h * 1.67;
  const cx = mellom(w * 0.42, sluttX, t);
  const cy = mellom(h * 0.97, sluttY, t);
  const r = mellom(w * 0.21, sluttR, t);
  const px = mellom(w * 0.37, w * 0.555, t);
  const py = mellom(h * 0.21, h * 0.6, t);
  const bx = mellom(w * 0.32, w * 0.13, t);
  const by = mellom(h * 0.11, h * 0.27, t);
  const inne = r * r - (px - cx) ** 2;
  const buY = inne > 0 ? cy + Math.sqrt(inne) : py;
  return { cx, cy, r, px, py, bx, by, buY: Math.min(buY, py) };
}

// Steg-filmen: én festet ramme gjennom ~12,7 skjermhøyder. Tre filmer spoles etter rullingen,
// stegpillene fylles, overskriften flimrer ved bytte, steg 3 tegner inntektsbuen og til slutt kommer spørsmålskortet.
export function Steg() {
  const redusert = useRedusert();
  if (redusert) return <StegStille />;
  return <StegFilm />;
}

function StegFilm() {
  const seksjon = useRef<HTMLElement>(null);
  const ramme = useRef<HTMLDivElement>(null);
  const filmer = useRef<(HTMLVideoElement | null)[]>([]);
  const chips = useRef<(HTMLLIElement | null)[]>([]);
  const tekst = useRef<HTMLParagraphElement>(null);
  const kort = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const flate = useRef<SVGRectElement>(null);
  const klipp = useRef<SVGCircleElement>(null);
  const ringer = useRef<(SVGCircleElement | null)[]>([]);
  const vannrett = useRef<SVGLineElement>(null);
  const linje = useRef<SVGLineElement>(null);
  const punkt = useRef<SVGGElement>(null);
  const etikett = useRef<HTMLSpanElement>(null);
  const belop = useRef<HTMLElement>(null);
  const belopBoks = useRef<HTMLParagraphElement>(null);
  const kropp = useRef<HTMLDivElement>(null);

  const [aktiv, setAktiv] = useState(0);
  const [visInntekt, setVisInntekt] = useState(false);
  const [visUtrop, setVisUtrop] = useState(false);

  useEffect(() => {
    const { gsap, ScrollTrigger } = startRulling();
    const mobil = window.innerWidth < 768;
    filmer.current.forEach((v, i) => {
      if (!v) return;
      v.src = `/video/${steg[i].video}${mobil ? "-854" : ""}.mp4`;
      v.preload = i === 0 ? "auto" : "metadata";
      v.load();
    });

    let w = window.innerWidth;
    let h = window.innerHeight;
    const maal = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      svg.current?.setAttribute("viewBox", `0 0 ${w} ${h}`);
    };
    maal();
    window.addEventListener("resize", maal);

    // Kortet nederst: inn med «bounceSmooth», ut dobbelt så raskt
    const kortInn = gsap.fromTo(
      kort.current,
      { autoAlpha: 0, scale: 0.98, yPercent: 10 },
      { autoAlpha: 1, scale: 1, yPercent: 0, duration: 0.5, ease: "back.out(1.7)", paused: true },
    );
    let kortVist = false;

    let p = 0;
    let gjeldende = 0;
    const sett = (el: Element | null, attr: Record<string, number>) => {
      if (el) for (const [k, v] of Object.entries(attr)) el.setAttribute(k, v.toFixed(1));
    };
    const tegnInntekt = (q: number) => {
      const { cx, cy, r, px, py, bx, by, buY } = ring(w, h, q);
      if (belopBoks.current && w >= 768) {
        belopBoks.current.style.left = `${bx}px`;
        belopBoks.current.style.top = `${by}px`;
      }
      ringer.current.forEach((c) => sett(c, { cx, cy, r }));
      sett(klipp.current, { cx, cy, r });
      sett(flate.current, { x: 0, y: 0, width: px, height: py });
      flate.current?.style.setProperty("opacity", `${Math.min(1, q * 1.5)}`);
      sett(vannrett.current, { x1: 0, x2: px, y1: py, y2: py });
      sett(linje.current, { x1: px, x2: px, y1: py, y2: buY });
      punkt.current?.setAttribute("transform", `translate(${px.toFixed(1)} ${py.toFixed(1)})`);
      const f = folgereLangsBue(inntekt.folgereFra, inntekt.folgereTil, q);
      if (etikett.current) {
        etikett.current.style.left = `${px}px`;
        etikett.current.style.top = `${py}px`;
        etikett.current.textContent = `${inntekt.med} ${f.toLocaleString("en-US")} ${inntekt.folgere}`;
      }
      if (belop.current) belop.current.textContent = `~${dollarHel(arsinntekt(f, inntekt.manedspris))}`;
    };

    const oppdater = () => {
      const t = stegTilstand(p);
      const i = t.aktiv;
      if (i !== gjeldende) {
        gjeldende = i;
        setAktiv(i);
      }
      chips.current.forEach((c, k) => c?.style.setProperty("--fremdrift", `${t.piller[k]}`));

      // Spol aktiv film etter fremdriften i steget
      const v = filmer.current[i];
      if (v && v.readyState >= 1 && !v.seeking && Number.isFinite(v.duration)) {
        const tid = t.film * (v.duration - 0.05);
        if (Math.abs(v.currentTime - tid) > 1 / 30) v.currentTime = tid;
      }

      // Steg 3: inntektsbuen tegnes i tredje overgang
      const siste = i === steg.length - 1;
      setVisInntekt(siste);
      setVisUtrop(siste && t.bue > 0.72);
      if (siste) tegnInntekt(t.bue);

      const ut = t.slutt > 0.3;
      if (ut !== kortVist) {
        kortVist = ut;
        if (ut) kortInn.timeScale(1).play();
        else kortInn.timeScale(2).reverse();
        // Kortet tar plassen til stegteksten, som hos referansen
        seksjon.current?.classList.toggle("har-kort", ut);
      }

      // Rammen krymper til avrundede hjørner i siste overgang
      const k = Math.min(1, t.slutt / 0.6);
      if (ramme.current) {
        const mobil = w < 768;
        const inn = mobil ? 0.75 : 1.5;
        ramme.current.style.inset = `${inn * k}rem`;
        ramme.current.style.borderRadius = `${(mobil ? 0.9375 : 1.5625) * k}rem`;
      }
    };

    // p = andel av seksjonens høyde (samme mål som referansens segmenter)
    const st = ScrollTrigger.create({
      trigger: seksjon.current,
      start: "top top",
      end: "bottom top",
      onUpdate: (self) => {
        p = self.progress;
      },
    });
    const auto = SEGMENTER.map((s) => autoSegment(seksjon.current!, `top+=${s.fra * 100}% top`, `top+=${s.til * 100}% top`, s.varighet));
    let raf = 0;
    const lokke = () => {
      oppdater();
      raf = requestAnimationFrame(lokke);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting) raf = requestAnimationFrame(lokke);
    });
    if (seksjon.current) io.observe(seksjon.current);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      st.kill();
      auto.forEach((a) => a.kill());
      kortInn.kill();
      window.removeEventListener("resize", maal);
    };
  }, []);

  // Brødteksten tones ut og inn ved stegbytte
  useEffect(() => {
    const el = tekst.current;
    if (!el) return;
    const { gsap } = startRulling();
    const tl = gsap.timeline();
    tl.fromTo(el, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.22, ease: "power2.out", delay: 0.12 });
    return () => {
      tl.kill();
    };
  }, [aktiv]);

  return (
    <section ref={seksjon} id="steg" className="steg" data-theme="dark" aria-label="How moal works" style={{ "--steg-skjermer": 12.7 } as React.CSSProperties}>
      <div className="steg__fest">
        <div ref={ramme} className="steg__ramme">
          {steg.map((s, i) => (
            <video
              key={s.video}
              ref={(el) => {
                filmer.current[i] = el;
              }}
              className={`steg__film${i === aktiv ? " er-aktiv" : ""}`}
              poster={`/video/${s.video}-plakat.avif`}
              muted
              playsInline
              aria-hidden="true"
              tabIndex={-1}
            />
          ))}
          <div className="steg__skygge" />

          <div className={`inntekt${visInntekt ? " er-synlig" : ""}`} aria-hidden={!visInntekt}>
            <svg ref={svg} className="inntekt__svg" aria-hidden="true">
              <defs>
                <filter id="inntekt-glod" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="7" />
                </filter>
                {/* Flaten ligger utenfor sirkelen: mellom buen og den vannrette linjen */}
                <mask id="inntekt-klipp" maskUnits="userSpaceOnUse" x="-10000" y="-10000" width="20000" height="20000">
                  <rect x="-10000" y="-10000" width="20000" height="20000" fill="#fff" />
                  <circle ref={klipp} fill="#000" />
                </mask>
              </defs>
              <rect ref={flate} className="inntekt__flate" mask="url(#inntekt-klipp)" />
              <circle ref={(el) => { ringer.current[0] = el; }} className="inntekt__glod" filter="url(#inntekt-glod)" />
              <circle ref={(el) => { ringer.current[1] = el; }} className="inntekt__bue" />
              <line ref={vannrett} className="inntekt__linje" />
              <line ref={linje} className="inntekt__linje" />
              <g ref={punkt}>
                <circle className="inntekt__punkt-ring" r="12" />
                <circle className="inntekt__punkt" r="4.5" />
              </g>
            </svg>
            <span ref={etikett} className="inntekt__etikett" />
            <p ref={belopBoks} className="inntekt__belop" aria-live="off">
              <small>{inntekt.forTekst}</small>
              <span>
                <strong ref={belop}>$0</strong>
                <small> {inntekt.perAr}</small>
              </span>
            </p>
          </div>

          {visUtrop ? <Flimmer som="p" tekst={inntekt.utrop} className="steg__utrop t-h3" spredning={0.6} /> : null}

          <div ref={kropp} className="steg__kropp">
            <ol className="steg__chips" aria-label="Steps">
              {steg.map((s, i) => (
                <li
                  key={s.video}
                  ref={(el) => {
                    chips.current[i] = el;
                  }}
                  className={`steg__chip${i === aktiv ? " er-aktiv" : ""}`}
                  aria-current={i === aktiv ? "step" : undefined}
                >
                  {i + 1}
                </li>
              ))}
            </ol>
            <div className="steg__tekst" aria-live="polite">
              <Flimmer som="h2" tekst={steg[aktiv].tittel} className="t-h3" spredning={0.45} />
              <p ref={tekst} className="t-body-l">
                {steg[aktiv].tekst}
              </p>
            </div>
          </div>

          <span className="pille pille--glass steg__note">
            <Info />
            {inntekt.note}
          </span>

          <div ref={kort} className="sporsmal">
            <div className="sporsmal__lockup">
              <span className="sporsmal__ikon" aria-hidden="true">
                <Merke />
              </span>
              <p className="t-h4">{sporsmal.tittel}</p>
            </div>
            <Knapp tekst={sporsmal.knapp} storrelse="xl" venteliste />
          </div>
        </div>
      </div>
    </section>
  );
}

// Redusert bevegelse: tre stillbilder med tekst, ingen festing eller spoling.
function StegStille() {
  return (
    <section id="steg" className="steg steg--stille" data-theme="dark" aria-label="How moal works">
      {steg.map((s, i) => (
        <div className="steg__panel" key={s.video}>
          <picture>
            <source media="(max-width: 767px)" srcSet={`/bilder/${s.video}-960.avif`} type="image/avif" />
            <source srcSet={`/bilder/${s.video}.avif`} type="image/avif" />
            <img src={`/bilder/${s.video}.webp`} alt="" loading="lazy" />
          </picture>
          <div className="steg__skygge" />
          <div className="steg__kropp">
            <ol className="steg__chips" aria-hidden="true">
              <li className="steg__chip er-aktiv">{i + 1}</li>
            </ol>
            <div className="steg__tekst">
              <h2 className="t-h3">{s.tittel}</h2>
              <p className="t-body-l">{s.tekst}</p>
            </div>
          </div>
        </div>
      ))}
      <div className="steg__panel" style={{ height: "auto", padding: "var(--luft-s) var(--kant)" }}>
        <div className="sporsmal" style={{ position: "relative", inset: "auto", opacity: 1, visibility: "visible", transform: "none" }}>
          <div className="sporsmal__lockup">
            <span className="sporsmal__ikon" aria-hidden="true">
              <Merke />
            </span>
            <p className="t-h4">{sporsmal.tittel}</p>
          </div>
          <Knapp tekst={sporsmal.knapp} storrelse="xl" venteliste />
        </div>
      </div>
    </section>
  );
}
