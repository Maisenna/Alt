// Glør i bokstavene, og en blåsebelg som gjør dem hvitere.
//
// Slik virker det:
// 1. Bokstavene tegnes som en maske i et 2D-lerret, med samme skrift og mål som <h1>.
// 2. En video av glør spilles inni masken (WebGL2).
// 3. Et lite varmekart (rutenett på CPU) får varme der pekeren går, stiger oppover og kjøles ned.
// 4. Varmen løfter fargene langs glødeskalaen og gir varmeflimmer.
// Siden fungerer uten dette: da fylles bokstavene med et stillbilde (CSS).

import { avles, klem } from "@/lib/glodeskala";

const VIDEO = "/video/glor-loop.mp4";
const KOLONNER = 96;
const MAKS_DPR = 1.25;
const MAKS_PIKSLER = 1_600_000;

const VS = `#version 300 es
in vec2 p;
out vec2 uv;
void main() {
  uv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
  gl_Position = vec4(p, 0.0, 1.0);
}`;

// Fargene er glødeskalaen fra DESIGN.md (g0–g5), i lineær RGB.
const FS = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 o;
uniform sampler2D uVideo;
uniform sampler2D uMaske;
uniform sampler2D uVarme;
uniform float uTid;
uniform vec4 uUtsnitt;

const vec3 G[6] = vec3[6](
  vec3(0.0044, 0.0037, 0.0033),
  vec3(0.0467, 0.0048, 0.0018),
  vec3(0.2705, 0.0116, 0.0027),
  vec3(0.7835, 0.0595, 0.0048),
  vec3(1.0000, 0.3813, 0.0423),
  vec3(1.0000, 0.8796, 0.6939)
);

vec3 skala(float t) {
  t = clamp(t, 0.0, 1.0) * 5.0;
  int i = int(min(floor(t), 4.0));
  return mix(G[i], G[i + 1], t - float(i));
}

float hash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
float stoy(vec2 q) {
  vec2 i = floor(q), f = fract(q);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

vec3 tilLin(vec3 c) { return pow(c, vec3(2.2)); }
vec3 tilSrgb(vec3 c) { return pow(c, vec3(1.0 / 2.2)); }

void main() {
  float v = texture(uVarme, uv).r;
  vec2 q = uv * vec2(18.0, 9.0) + vec2(0.0, uTid * 0.9);
  vec2 s = vec2(stoy(q), stoy(q + 17.3)) - 0.5;
  vec2 flimmer = s * (0.0018 + 0.010 * v) * vec2(0.7, 1.4);

  float m = texture(uMaske, uv + flimmer * 0.3).a;
  if (m < 0.003) { o = vec4(0.0); return; }

  vec3 video = tilLin(texture(uVideo, uUtsnitt.xy + clamp(uv + flimmer, 0.0, 1.0) * uUtsnitt.zw).rgb);
  float lys = dot(video, vec3(0.2126, 0.7152, 0.0722));

  // Blåsebelgen: lyse glør går mot gult og hvitt, mørkt kull mot mørk rød.
  float t = pow(lys, 0.45) * 0.62 + v * (0.30 + 0.75 * pow(lys, 0.35));
  vec3 farge = mix(video, skala(t), clamp(v * 1.3, 0.0, 0.92));
  farge += skala(0.35 + v * 0.4) * v * 0.12;

  // Bokstavene blir aldri helt svarte, så ordet kan leses også der kullet er mørkt.
  farge = max(farge, G[1] * 0.85);
  o = vec4(tilSrgb(farge) * m, m);
}`;

type Motor = { stopp: () => void };

export function startGlod(boks: HTMLElement, lerret: HTMLCanvasElement, maler: HTMLElement | null): Motor | null {
  const gl = lerret.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
  const tittel = boks.querySelector("h1");
  if (!gl || !tittel) return null;

  const program = lagProgram(gl);
  if (!program) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const pLok = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(pLok);
  gl.vertexAttribPointer(pLok, 2, gl.FLOAT, false, 0, 0);

  const uTid = gl.getUniformLocation(program, "uTid");
  const uUtsnitt = gl.getUniformLocation(program, "uUtsnitt");
  gl.uniform1i(gl.getUniformLocation(program, "uVideo"), 0);
  gl.uniform1i(gl.getUniformLocation(program, "uMaske"), 1);
  gl.uniform1i(gl.getUniformLocation(program, "uVarme"), 2);

  const texVideo = lagTekstur(gl, 0);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([14, 12, 11, 255]));
  const texMaske = lagTekstur(gl, 1);
  const texVarme = lagTekstur(gl, 2);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const maske = document.createElement("canvas");
  const video = document.createElement("video");
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.preload = "auto";
  video.setAttribute("aria-hidden", "true");
  video.src = VIDEO;

  // Varmekartet. Rad 0 er øverst.
  let rader = 32;
  let varme = new Float32Array(KOLONNER * rader);
  let bytes = new Uint8Array(KOLONNER * rader);
  let breddePx = 1;
  let hoydePx = 1;
  let vidUtsnitt: [number, number, number, number] = [0, 0, 1, 1];

  let nyttBilde = true;
  let harVideo = false;
  let synlig = true;
  let kjorer = false;
  let stoppet = false;
  let raf = 0;
  let forrige = 0;
  let tid = 0;
  let sistePeker = -Infinity;
  let peker: { x: number; y: number } | null = null;
  const strok: { x0: number; y0: number; x1: number; y1: number; fart: number }[] = [];
  let malerVerdi = 0.35;
  let malerTekst = "";
  let malerOppdatert = 0;

  function maal() {
    if (stoppet) return;
    const stil = getComputedStyle(tittel!);
    const rect = tittel!.getBoundingClientRect();
    const boksRect = boks.getBoundingClientRect();
    const fontPx = parseFloat(stil.fontSize);
    const blodX = fontPx * 0.04;
    const blodY = fontPx * 0.16;
    const cssB = rect.width + blodX * 2;
    const cssH = rect.height + blodY * 2;
    let dpr = Math.min(window.devicePixelRatio || 1, MAKS_DPR);
    if (cssB * cssH * dpr * dpr > MAKS_PIKSLER) dpr = Math.sqrt(MAKS_PIKSLER / (cssB * cssH));
    breddePx = Math.max(1, Math.round(cssB * dpr));
    hoydePx = Math.max(1, Math.round(cssH * dpr));

    Object.assign(lerret.style, {
      left: `${rect.left - boksRect.left - blodX}px`,
      top: `${rect.top - boksRect.top - blodY}px`,
      width: `${cssB}px`,
      height: `${cssH}px`,
    });
    lerret.width = breddePx;
    lerret.height = hoydePx;
    gl!.viewport(0, 0, breddePx, hoydePx);

    // Masken: samme tekst, skrift, sporing og grunnlinje som i <h1>.
    maske.width = breddePx;
    maske.height = hoydePx;
    const ctx = maske.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, breddePx, hoydePx);
      ctx.scale(dpr, dpr);
      ctx.font = `${stil.fontWeight} ${fontPx}px ${stil.fontFamily}`;
      if ("letterSpacing" in ctx) ctx.letterSpacing = stil.letterSpacing === "normal" ? "0px" : stil.letterSpacing;
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#fff";
      const tekst = stil.textTransform === "uppercase" ? tittel!.textContent!.toUpperCase() : tittel!.textContent!;
      const m = ctx.measureText(tekst);
      const linje = parseFloat(stil.lineHeight) || fontPx;
      const grunnlinje = (linje - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      ctx.fillText(tekst, blodX + parseFloat(stil.paddingLeft), blodY + parseFloat(stil.paddingTop) + grunnlinje);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
    gl!.activeTexture(gl!.TEXTURE1);
    gl!.bindTexture(gl!.TEXTURE_2D, texMaske);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, maske);

    // Varmekartet følger formen på lerretet.
    const nyeRader = Math.round(klem((KOLONNER * hoydePx) / breddePx, 12, 96));
    if (nyeRader !== rader) {
      rader = nyeRader;
      varme = new Float32Array(KOLONNER * rader);
      bytes = new Uint8Array(KOLONNER * rader);
    }

    // Videoen dekker lerretet. Toppen av videoen er mørk, så utsnittet legges mot bunnen.
    const a = breddePx / hoydePx;
    const va = video.videoWidth && video.videoHeight ? video.videoWidth / video.videoHeight : 16 / 9;
    // Vi bruker bare den nederste delen av videoen, der glørne er.
    const hv = Math.min(0.6, va / a, 1);
    const wv = (hv * a) / va;
    vidUtsnitt = [(1 - wv) / 2, 1 - hv - 0.02, wv, hv];
    gl!.uniform4f(uUtsnitt, ...vidUtsnitt);
  }

  function blas(dt: number) {
    const radius = KOLONNER * 0.09;
    const r2 = radius * radius;
    const kilder = strok.splice(0);
    // Uten peker en stund: et svakt pust som vandrer langs ordet.
    if (performance.now() - sistePeker > 2500) {
      const x = 0.5 + 0.42 * Math.sin(tid * 0.23);
      const y = 0.55 + 0.25 * Math.sin(tid * 0.41 + 1.3);
      kilder.push({ x0: x, y0: y, x1: x, y1: y, fart: -0.07 });
    }
    for (const k of kilder) {
      const styrke = k.fart < 0 ? -k.fart : klem(0.7 + k.fart / 1500, 0.7, 1.8);
      const lengde = Math.hypot((k.x1 - k.x0) * KOLONNER, (k.y1 - k.y0) * rader);
      const steg = Math.max(1, Math.ceil(lengde / (radius * 0.5)));
      const mengde = (styrke * dt * 7) / steg;
      for (let s = 1; s <= steg; s++) {
        const cx = (k.x0 + ((k.x1 - k.x0) * s) / steg) * KOLONNER;
        const cy = (k.y0 + ((k.y1 - k.y0) * s) / steg) * rader;
        const x0 = Math.max(0, Math.floor(cx - radius * 2));
        const x1 = Math.min(KOLONNER - 1, Math.ceil(cx + radius * 2));
        const y0 = Math.max(0, Math.floor(cy - radius * 2));
        const y1 = Math.min(rader - 1, Math.ceil(cy + radius * 2));
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const d2 = (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2;
            const i = y * KOLONNER + x;
            varme[i] = Math.min(1, varme[i] + mengde * Math.exp(-d2 / r2));
          }
        }
      }
    }

    // Varmen stiger og kjøles ned.
    const stig = Math.min(1, dt * 2.2);
    const kjol = Math.exp(-dt * 0.6);
    let maks = 0;
    for (let y = 0; y < rader; y++) {
      for (let x = 0; x < KOLONNER; x++) {
        const i = y * KOLONNER + x;
        const under = y + 1 < rader ? varme[i + KOLONNER] : 0;
        const v = (varme[i] + (under - varme[i]) * stig * 0.5) * kjol;
        varme[i] = v;
        if (v > maks) maks = v;
        bytes[i] = Math.round(v * 255);
      }
    }
    gl!.activeTexture(gl!.TEXTURE2);
    gl!.bindTexture(gl!.TEXTURE_2D, texVarme);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.R8, KOLONNER, rader, 0, gl!.RED, gl!.UNSIGNED_BYTE, bytes);
    return maks;
  }

  function oppdaterMaler(maks: number, na: number) {
    if (!maler) return;
    const mal = 0.3 + maks * 0.66;
    malerVerdi += (mal - malerVerdi) * 0.08;
    maler.style.setProperty("--glod", malerVerdi.toFixed(4));
    maler.dataset.side = malerVerdi > 0.5 ? "v" : "h";
    if (na - malerOppdatert < 160) return;
    malerOppdatert = na;
    const tekst = `ca. ${avles(malerVerdi).grader.toLocaleString("nb-NO")} °C`;
    if (tekst !== malerTekst) {
      malerTekst = tekst;
      const felt = maler.querySelector("[data-grader]");
      if (felt) felt.textContent = tekst;
    }
  }

  function tegn(na: number) {
    raf = 0;
    if (!kjorer) return;
    // Videoen har 24 bilder i sekundet. 30 tegninger i sekundet holder, og sparer strøm.
    if (forrige && na - forrige < 1000 / 30 - 3) {
      raf = requestAnimationFrame(tegn);
      return;
    }
    const dt = forrige ? Math.min(0.05, (na - forrige) / 1000) : 0.016;
    forrige = na;
    tid += dt;

    if (video.readyState >= 2 && nyttBilde) {
      gl!.activeTexture(gl!.TEXTURE0);
      gl!.bindTexture(gl!.TEXTURE_2D, texVideo);
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, video);
      if (!harVideo) {
        harVideo = true;
        maal();
      }
      if ("requestVideoFrameCallback" in video) nyttBilde = false;
    }

    const maks = blas(dt);
    gl!.uniform1f(uTid, tid);
    gl!.clearColor(0, 0, 0, 0);
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, 4);
    if (harVideo && !("levende" in boks.dataset)) boks.dataset.levende = "";
    oppdaterMaler(maks, na);
    raf = requestAnimationFrame(tegn);
  }

  function vurder() {
    const skal = synlig && document.visibilityState === "visible";
    if (skal && !kjorer) {
      kjorer = true;
      forrige = 0;
      video.play().catch(() => {});
      raf = requestAnimationFrame(tegn);
    } else if (!skal && kjorer) {
      kjorer = false;
      video.pause();
      cancelAnimationFrame(raf);
    }
  }

  const venteBilde = () => {
    nyttBilde = true;
    video.requestVideoFrameCallback(venteBilde);
  };
  if ("requestVideoFrameCallback" in video) video.requestVideoFrameCallback(venteBilde);

  function tilUv(e: PointerEvent) {
    const r = lerret.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  }
  const sone = boks.closest("section") ?? boks;
  const naarPeker = (e: PointerEvent) => {
    const p = tilUv(e);
    const na = performance.now();
    if (peker) {
      const dtP = Math.max(1, na - sistePeker) / 1000;
      const r = lerret.getBoundingClientRect();
      const fart = Math.hypot((p.x - peker.x) * r.width, (p.y - peker.y) * r.height) / dtP;
      strok.push({ x0: peker.x, y0: peker.y, x1: p.x, y1: p.y, fart });
    }
    peker = p;
    sistePeker = na;
  };
  const naarTrykk = (e: PointerEvent) => {
    const p = tilUv(e);
    strok.push({ x0: p.x, y0: p.y, x1: p.x, y1: p.y, fart: 2400 });
    peker = p;
    sistePeker = performance.now();
  };
  const naarUte = () => {
    peker = null;
  };
  sone.addEventListener("pointermove", naarPeker as EventListener, { passive: true });
  sone.addEventListener("pointerdown", naarTrykk as EventListener, { passive: true });
  sone.addEventListener("pointerleave", naarUte);

  const io = new IntersectionObserver(([e]) => {
    synlig = e.isIntersecting;
    vurder();
  });
  io.observe(boks);
  const ro = new ResizeObserver(() => maal());
  ro.observe(tittel);
  document.addEventListener("visibilitychange", vurder);
  const tapt = (e: Event) => {
    e.preventDefault();
    stopp();
  };
  lerret.addEventListener("webglcontextlost", tapt);

  // Masken må tegnes med den ekte skriften.
  document.fonts.ready.then(() => {
    if (!stoppet) maal();
  });
  maal();
  vurder();

  function stopp() {
    stoppet = true;
    kjorer = false;
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener("visibilitychange", vurder);
    sone.removeEventListener("pointermove", naarPeker as EventListener);
    sone.removeEventListener("pointerdown", naarTrykk as EventListener);
    sone.removeEventListener("pointerleave", naarUte);
    lerret.removeEventListener("webglcontextlost", tapt);
    video.pause();
    video.removeAttribute("src");
    video.load();
    delete boks.dataset.levende;
  }

  return { stopp };
}

function lagTekstur(gl: WebGL2RenderingContext, enhet: number) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + enhet);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}

function lagProgram(gl: WebGL2RenderingContext) {
  const lag = (type: number, kilde: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, kilde);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn("Glød: shader", gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  };
  const vs = lag(gl.VERTEX_SHADER, VS);
  const fs = lag(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return null;
  const p = gl.createProgram()!;
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    console.warn("Glød: program", gl.getProgramInfoLog(p));
    return null;
  }
  return p;
}
