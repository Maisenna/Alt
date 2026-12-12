"use client";
import { useEffect, useRef, useState } from "react";
import { inntekt, sporsmal, steg } from "@/content/side";
import { SEGMENTER, STEG_SPENN, stegTilstand } from "@/lib/steg";
import { styrFilm } from "@/lib/film";
import { stegSveip, SVEIP_HALV } from "@/lib/sveip";
import { STEG_UTSNITT_MOBIL } from "./piksel";
import type { StegSveiper } from "./steg-sveip";
import { arsinntekt, dollarHel, folgereLangsBue } from "@/lib/tall";
import { Flimmer } from "./Flimmer";
import { Info, Merke } from "./Ikon";
import { Knapp } from "./Knapp";
import { autoSegment, startRulling } from "./rulling";
import { useRedusert } from "./useRedusert";


// Inntektsgrafikken: en lysende ring som starter rundt rattet i filmen og vokser til en stor bue.
// Punktet flytter seg nedover og mot høyre mens beløpet stiger; flaten under buen fylles opp til punktet.
// Rattet er målt i filmbildet (andel av bredde/høyde), så ringen treffer med samme utsnitt som filmen.
const myk = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const mellom = (a: number, b: number, t: number) => a + (b - a) * t;
const RATT = { x: 0.428, y: 0.97, r: 0.189 };
export function ring(w: number, h: number, q: number, utsnittX = 0.5) {
  const t = myk(q);
  // Filmen (16:9) dekker flaten som object-fit: cover med object-position utsnittX
  const k = Math.max(w / 16, h / 9);
  const fw = 16 * k;
  const fh = 9 * k;
  const ox = (w - fw) * utsnittX;
  const oy = (h - fh) * 0.5;
  const startX = ox + RATT.x * fw;
  const startY = oy + RATT.y * fh;
  const startR = RATT.r * fw;
  const smal = w < 768;
  // Sluttbuen er nedre del av en stor sirkel med sentrum oppe til venstre: flat inn fra venstre, bratt opp mot høyre
  const slutt = smal ? { x: -0.1 * w, y: 0.167 * h, r: 1.115 * w } : { x: 0, y: -h * 1.15, r: h * 1.67 };
  const pkt = smal
    ? { x0: w * 0.4, y0: h * 0.54, x1: w * 0.6, y1: h * 0.72 }
    : { x0: w * 0.37, y0: h * 0.21, x1: w * 0.555, y1: h * 0.6 };
  const cx = mellom(startX, slutt.x, t);
  const cy = mellom(startY, slutt.y, t);
  const r = mellom(startR, slutt.r, t);
  const px = mellom(pkt.x0, pkt.x1, t);
  const py = mellom(pkt.y0, pkt.y1, t);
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
  const fest = useRef<HTMLDivElement>(null);
  const ramme = useRef<HTMLDivElement>(null);
  const sveipLerret = useRef<HTMLCanvasElement>(null);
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
  // Filmen som vises (forrige steg ligger under til pikselsveipet er ferdig)
  const [under, setUnder] = useState(0);
  const [visInntekt, setVisInntekt] = useState(false);
  const [visUtrop, setVisUtrop] = useState(false);

  useEffect(() => {
    const { gsap, ScrollTrigger } = startRulling();
    const mobil = window.innerWidth < 768;
    filmer.current.forEach((v, i) => {
      if (!v) return;
      v.src = `/video/${steg[i].video}${mobil ? "-854" : ""}.mp4`;
      v.preload = "auto";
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
    let gjeldendeUnder = 0;
    let sveiper: StegSveiper | null = null;
    let avbrutt = false;
    import("./steg-sveip").then(({ lagStegSveip }) => {
      if (avbrutt || !sveipLerret.current) return;
      sveiper = lagStegSveip(sveipLerret.current, filmer.current, STEG_UTSNITT_MOBIL);
    });
    const grenser = [STEG_SPENN[1][0], STEG_SPENN[2][0]];
    const klem = (v: number) => Math.min(1, Math.max(0, v));
    const spol = (j: number) => {
      const v = filmer.current[j];
      if (!v) return;
      // Et nytt steg begynner å spole først når sveipet er ferdig, så det tar over fra første bilde
      const [a0, b] = STEG_SPENN[j];
      const a = j > 0 ? a0 + SVEIP_HALV : a0;
      // Filmen spiller fram til målet (søk bare ved hopp eller rulling bakover)
      styrFilm(v, klem((p - a) / (b - a)) * (v.duration - 0.05));
    };
    const sett = (el: Element | null, attr: Record<string, number>) => {
      if (el) for (const [k, v] of Object.entries(attr)) el.setAttribute(k, v.toFixed(1));
    };
    const tegnInntekt = (q: number) => {
      const smal = w < 768;
      const { cx, cy, r, px, py, bx, by, buY } = ring(w, h, q, smal ? STEG_UTSNITT_MOBIL[2] / 100 : 0.5);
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
        // På smal skjerm står etiketten under beløpet (CSS), som hos referansen
        etikett.current.style.left = smal ? "" : `${px}px`;
        etikett.current.style.top = smal ? "" : `${py}px`;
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

      // Pikselsveipet: forrige film ligger under, den nye tegnes oppå med båndet
      const sv = stegSveip(p, grenser);
      if (sv.under !== gjeldendeUnder) {
        gjeldendeUnder = sv.under;
        setUnder(sv.under);
      }
      spol(sv.under);
      if (sv.inn >= 0) spol(sv.inn);
      filmer.current.forEach((f, j) => {
        if (f && j !== sv.under && j !== sv.inn && !f.paused) f.pause();
      });
      // Til filmen under har et ferdig bilde (etter spoling), holder lerretet første bilde oppå
      const vu = filmer.current[sv.under];
      const klar = !vu || (vu.readyState >= 2 && !vu.seeking);
      if (sv.inn >= 0) sveiper?.tegn(sv.inn, sv.s);
      else if (!klar && sv.under > 0) sveiper?.tegn(sv.under, 1);
      else sveiper?.tegn(-1, 0);

      // Steg 3: inntektsbuen tegnes i tredje overgang (etter at sveipet er ferdig)
      const siste = i === steg.length - 1 && sv.under === steg.length - 1;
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
    // Filmen vises først når den er festet; før det viser hero-lerretet steg 1
    const festet = ScrollTrigger.create({
      trigger: seksjon.current,
      start: "top top",
      end: "max",
      toggleClass: { targets: fest.current!, className: "er-festet" },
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
      avbrutt = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      st.kill();
      festet.kill();
      sveiper?.stopp();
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
      <div ref={fest} className="steg__fest">
        <div ref={ramme} className="steg__ramme">
          {steg.map((s, i) => (
            <video
              key={s.video}
              ref={(el) => {
                filmer.current[i] = el;
              }}
              className={`steg__film${i === under ? " er-aktiv" : ""}`}
              style={{ "--utsnitt": `${STEG_UTSNITT_MOBIL[i]}%` } as React.CSSProperties}
              poster={`/video/${s.video}-plakat.avif`}
              muted
              playsInline
              aria-hidden="true"
              tabIndex={-1}
            />
          ))}
          <canvas ref={sveipLerret} className="steg__sveip" aria-hidden="true" />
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
