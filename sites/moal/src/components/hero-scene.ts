// Hero-scenen: filmen av personen som bakgrunn (spoles med rullingen) med prikkraster,
// og en sky av svevende app-kort i 3D rundt hodet. Egen kode og egne kort; ingen filer fra referansen.
import * as THREE from "three";
import { heroFaser } from "@/lib/sveip";
import { PIKSEL_GLSL, rutestorrelse, STEG_UTSNITT_MOBIL } from "./piksel";

export type HeroScene = {
  settFremdrift: (p: number) => void;
  settAapning: (a: number) => void;
  stopp: () => void;
};

type Kortdata = { navn: string; pris: string; endring: number; type: "graf" | "liste" | "prosent" };

// Fiktive navn og tall, bare til illustrasjon (siden viser «Visuals are illustrative only»).
const KORT: Kortdata[] = [
  { navn: "NRTH", pris: "$14,311.28", endring: 2.4, type: "graf" },
  { navn: "VLTA", pris: "$812.40", endring: -1.2, type: "graf" },
  { navn: "Growth", pris: "+48.2%", endring: 48.2, type: "prosent" },
  { navn: "KORA", pris: "$2,150.00", endring: 0.8, type: "liste" },
  { navn: "LUMN", pris: "$96.12", endring: 3.1, type: "graf" },
  { navn: "Income", pris: "+12.6%", endring: 12.6, type: "prosent" },
  { navn: "ASTR", pris: "$431.77", endring: -0.6, type: "graf" },
  { navn: "Tech", pris: "$7,402.10", endring: 1.9, type: "liste" },
  { navn: "BRIX", pris: "$58.03", endring: 4.4, type: "graf" },
  { navn: "Value", pris: "+21.0%", endring: 21, type: "prosent" },
  { navn: "OREN", pris: "$1,209.55", endring: -2.1, type: "graf" },
  { navn: "SOLE", pris: "$340.18", endring: 0.4, type: "liste" },
  { navn: "PIKE", pris: "$22.91", endring: 5.2, type: "graf" },
  { navn: "Dividend", pris: "+7.9%", endring: 7.9, type: "prosent" },
  { navn: "MERI", pris: "$664.00", endring: -0.9, type: "graf" },
  { navn: "HALO", pris: "$118.47", endring: 1.1, type: "graf" },
  { navn: "Energy", pris: "$3,880.20", endring: 2.7, type: "liste" },
  { navn: "TIDE", pris: "$75.66", endring: -1.8, type: "graf" },
  { navn: "Global", pris: "+31.5%", endring: 31.5, type: "prosent" },
  { navn: "FJRD", pris: "$509.30", endring: 0.6, type: "graf" },
];

function frø(n: number) {
  let s = n * 9973 + 17;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function rundRekt(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function tegnKort(d: Kortdata, i: number): HTMLCanvasElement {
  const W = 512;
  const H = d.type === "prosent" ? 400 : 336;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const r = frø(i + 3);
  const gronn = "#3cbe69";
  const rod = "#e5484d";
  const farge = d.endring >= 0 ? gronn : rod;
  const font = (s: number) => `${s}px "Geist", "Helvetica Neue", Arial, sans-serif`;

  rundRekt(g, 2, 2, W - 4, H - 4, 34);
  g.fillStyle = "rgba(20,20,22,0.94)";
  g.fill();
  g.strokeStyle = "rgba(255,255,255,0.10)";
  g.lineWidth = 2;
  g.stroke();

  // Topp: merke + navn + endring
  g.fillStyle = "rgba(241,242,243,0.10)";
  g.beginPath();
  g.arc(48, 50, 18, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#f1f2f3";
  g.font = font(18);
  g.textBaseline = "middle";
  g.fillText(d.navn.slice(0, 1), 42, 51);
  g.font = font(24);
  g.fillText(d.navn, 78, 51);
  const pille = `${d.endring >= 0 ? "+" : ""}${d.endring.toFixed(1)}%`;
  g.font = font(20);
  const pw = g.measureText(pille).width + 28;
  rundRekt(g, W - pw - 26, 34, pw, 34, 17);
  g.fillStyle = d.endring >= 0 ? "rgba(60,190,105,0.18)" : "rgba(229,72,77,0.18)";
  g.fill();
  g.fillStyle = farge;
  g.fillText(pille, W - pw - 12, 52);

  if (d.type === "liste") {
    g.fillStyle = "#f1f2f3";
    g.font = font(40);
    g.fillText(d.pris, 30, 118);
    for (let k = 0; k < 3; k++) {
      const y = 178 + k * 50;
      g.fillStyle = "rgba(241,242,243,0.08)";
      g.fillRect(30, y - 22, W - 60, 1);
      g.fillStyle = "rgba(241,242,243,0.6)";
      g.font = font(18);
      g.fillText(["Weight", "Holdings", "Since"][k], 30, y);
      const bw = 80 + r() * 140;
      rundRekt(g, W - 30 - bw, y - 8, bw, 16, 8);
      g.fillStyle = k === 0 ? farge : "rgba(241,242,243,0.25)";
      g.fill();
    }
  } else if (d.type === "prosent") {
    g.fillStyle = farge;
    g.font = font(76);
    g.fillText(d.pris, 30, 150);
    g.fillStyle = "rgba(241,242,243,0.5)";
    g.font = font(18);
    g.fillText("year to date", 32, 205);
    const n = 9;
    for (let k = 0; k < n; k++) {
      const h = 30 + r() * 110 * (k / n + 0.3);
      rundRekt(g, 30 + k * 50, H - 30 - h, 34, h, 8);
      g.fillStyle = k === n - 1 ? farge : "rgba(241,242,243,0.16)";
      g.fill();
    }
  } else {
    g.fillStyle = "#f1f2f3";
    g.font = font(44);
    g.fillText(d.pris, 30, 122);
    const n = 36;
    const pkt: [number, number][] = [];
    let v = 0.5;
    for (let k = 0; k < n; k++) {
      v += (r() - 0.5) * 0.16 + (d.endring >= 0 ? 0.012 : -0.012);
      v = Math.min(0.95, Math.max(0.05, v));
      pkt.push([30 + (k * (W - 60)) / (n - 1), H - 30 - v * 130]);
    }
    const grad = g.createLinearGradient(0, H - 170, 0, H - 20);
    grad.addColorStop(0, d.endring >= 0 ? "rgba(60,190,105,0.35)" : "rgba(229,72,77,0.3)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.beginPath();
    pkt.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.lineTo(W - 30, H - 24);
    g.lineTo(30, H - 24);
    g.closePath();
    g.fillStyle = grad;
    g.fill();
    g.beginPath();
    pkt.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.strokeStyle = farge;
    g.lineWidth = 3;
    g.stroke();
  }
  return c;
}

const BAK_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

// Bakgrunnen: filmen av personen med fint prikkraster og et varmt lys som følger musa (normaler fra dybdekartet).
// Inn fra lasteskjermen og ut ved rulling løses personen opp etter dybde med pikselbåndet (se piksel.ts).
// Mot slutten sveipes første bilde i steg 1 inn i samme lerret, så steg-filmen tar over uten skjøt.
const BAK_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uVideo;
uniform sampler2D uDybdeA;
uniform sampler2D uDybdeB;
uniform float uDybdeMiks;
uniform sampler2D uSteg1;
uniform sampler2D uSteg1Dybde;
uniform vec2 uSkjerm;
uniform vec2 uKilde;
uniform vec2 uSteg1Kilde;
uniform vec2 uPos;
uniform float uZoom;
uniform vec2 uPosSteg1;
uniform float uAapning;
uniform float uUt;
uniform float uSteg1Fase;
uniform vec2 uMus;
uniform float uTilfeldig;
uniform float uCelle;
uniform float uDpr;
${PIKSEL_GLSL}

float dybde(vec2 uv) {
  return mix(texture2D(uDybdeA, uv).r, texture2D(uDybdeB, uv).r, uDybdeMiks);
}

void main() {
  vec2 uv = dekk(vUv, uSkjerm, uKilde, uPos, uZoom);
  float inne = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  // Når filmen er mindre enn skjermen (smal skjerm), tones toppen mykt ut
  float topp = mix(1.0 - smoothstep(0.84, 1.0, uv.y), 1.0, step(0.999, uZoom));
  vec2 uvk = clamp(uv, 0.0, 1.0);
  vec3 f = texture2D(uVideo, uvk).rgb * inne * topp;
  float lum = dot(f, vec3(0.299, 0.587, 0.114));

  // Fint prikkraster i mellomtonene (skjermpiksler)
  float celle = 5.0 * uDpr;
  vec2 q = mod(gl_FragCoord.xy, celle) - celle * 0.5;
  float rr = length(q) / (celle * 0.5);
  float prikk = smoothstep(sqrt(lum) * 1.05, sqrt(lum) * 1.05 - 0.25, rr);
  float maske = smoothstep(0.05, 0.25, lum) * (1.0 - smoothstep(0.55, 0.9, lum));
  vec3 rast = vec3(prikk) * vec3(0.95, 0.96, 0.97) * (0.55 + lum * 0.6);
  f = mix(f, max(f * 0.65, rast * f * 1.6), maske * 0.38);

  // Varmt lys fra musa: normaler fra dybdekartet
  float d = dybde(uvk) * inne;
  vec2 e = vec2(2.0) / vec2(512.0, 288.0);
  float dx = dybde(uvk + vec2(e.x, 0.0)) - dybde(uvk - vec2(e.x, 0.0));
  float dy = dybde(uvk + vec2(0.0, e.y)) - dybde(uvk - vec2(0.0, e.y));
  vec3 n = normalize(vec3(-dx * 28.0, -dy * 28.0, 1.0));
  vec3 L = normalize(vec3(0.55 - uMus.x * 0.9, 0.35 - uMus.y * 0.7, 0.5));
  float lys = pow(max(dot(n, L), 0.0), 3.0) * smoothstep(0.18, 0.45, d) * smoothstep(0.2, 0.7, vUv.y + 0.15);
  f += vec3(1.0, 0.72, 0.5) * lys * 0.22 * (0.4 + lum);

  // Pikselsveip etter dybde (grov dybde per rute, så kantene blir trappete som rutene)
  vec2 celler = pkCeller(uSkjerm, uCelle);
  vec2 midt = pkMidt(vUv, celler);
  vec2 uvM = dekk(midt, uSkjerm, uKilde, uPos, uZoom);
  float dP = dybde(clamp(uvM, 0.0, 1.0)) * step(0.0, uvM.y) * step(uvM.y, 1.0);
  float synlig = step(pkTerskel(uAapning), dP) * step(dP, pkTerskel(uUt));
  float eInn = pkBaand(dP, uAapning) * (1.0 - step(0.999, uAapning)) * step(0.001, uAapning);
  float eUt = pkBaand(dP, uUt) * step(0.001, uUt);
  float stoey = pow(pkHash(floor(vUv * celler / 4.0) + uTilfeldig), 2.0) * 2.0;
  vec3 tone = vec3(0.86, 0.62, 0.46);
  vec3 col = f * synlig;
  vec4 r = pkRaster(uVideo, vUv, celler, max(eInn, eUt), stoey, tone, uSkjerm, uKilde, uPos, uZoom);
  col = r.rgb + col * (1.0 - r.a);

  // Steg 1 sveipes inn (samme utsnitt og skygge som steg-filmen)
  if (uSteg1Fase > 0.0) {
    vec2 uvS = dekk(vUv, uSkjerm, uSteg1Kilde, uPosSteg1, 1.0);
    vec2 uvSM = dekk(midt, uSkjerm, uSteg1Kilde, uPosSteg1, 1.0);
    float dS = texture2D(uSteg1Dybde, uvSM).r;
    float visS = step(pkTerskel(uSteg1Fase), dS);
    vec3 s1 = texture2D(uSteg1, uvS).rgb;
    float y = vUv.y;
    s1 *= 1.0 - 0.7 * max(0.0, 1.0 - y / 0.38);
    s1 *= 1.0 - 0.35 * max(0.0, 1.0 - (1.0 - y) / 0.25);
    col = mix(col, s1, visS);
    float eS = pkBaand(dS, uSteg1Fase) * (1.0 - step(0.999, uSteg1Fase));
    vec4 rS = pkRaster(uSteg1, vUv, celler, eS, stoey, tone, uSkjerm, uSteg1Kilde, uPosSteg1, 1.0);
    col = rS.rgb + col * (1.0 - rS.a);
  }
  gl_FragColor = vec4(col, 1.0);
}
`;

export function lagHeroScene(lerret: HTMLCanvasElement, video: HTMLVideoElement): HeroScene | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: lerret, antialias: true, alpha: false, powerPreference: "high-performance" });
  } catch {
    return null;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x0d0d0d, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  kamera.position.set(0, 0, 8);

  // Bakgrunn: fullskjerms firkant tegnet først
  const bakScene = new THREE.Scene();
  const bakKamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // Fargene sendes rett gjennom egne shadere (ingen sRGB-omregning), så filmen får samme lysstyrke som i <video>
  const tekstur = new THREE.VideoTexture(video);
  tekstur.colorSpace = THREE.NoColorSpace;
  tekstur.minFilter = THREE.LinearFilter;
  // Dybdekart (data, ikke farge) og første bilde i steg 1
  const laster = new THREE.TextureLoader();
  const data = (url: string) => {
    const t = laster.load(url);
    t.colorSpace = THREE.NoColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    return t;
  };
  const smal = window.innerWidth < 768;
  const steg1 = laster.load(smal ? "/video/steg-1-plakat-854.avif" : "/video/steg-1-plakat.avif");
  steg1.colorSpace = THREE.NoColorSpace;
  steg1.minFilter = THREE.LinearFilter;
  steg1.generateMipmaps = false;
  const dybder = [data("/video/hero-0-dybde.webp"), data("/video/hero-60-dybde.webp"), data("/video/steg-1-dybde.webp")];
  const bakMat = new THREE.ShaderMaterial({
    vertexShader: BAK_VERT,
    fragmentShader: BAK_FRAG,
    uniforms: {
      uVideo: { value: tekstur },
      uDybdeA: { value: dybder[0] },
      uDybdeB: { value: dybder[1] },
      uDybdeMiks: { value: 0 },
      uSteg1: { value: steg1 },
      uSteg1Dybde: { value: dybder[2] },
      uSkjerm: { value: new THREE.Vector2(1, 1) },
      uKilde: { value: new THREE.Vector2(16, 9) },
      uSteg1Kilde: { value: new THREE.Vector2(16, 9) },
      uPos: { value: new THREE.Vector2(0.58, 0.5) },
      uZoom: { value: 1 },
      uPosSteg1: { value: new THREE.Vector2(0.5, 0.5) },
      uAapning: { value: 0 },
      uUt: { value: 0 },
      uSteg1Fase: { value: 0 },
      uMus: { value: new THREE.Vector2(0, 0) },
      uTilfeldig: { value: 0 },
      uCelle: { value: rutestorrelse(window.innerWidth) },
      uDpr: { value: dpr },
    },
    depthTest: false,
    depthWrite: false,
  });
  bakScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bakMat));

  // Kortskyen. HODE er omtrent der hodet står i filmen (verdenskoordinater ved z = 0).
  const HODE = { x: 0.85, y: 0.75 };
  const gruppe = new THREE.Group();
  scene.add(gruppe);
  const r = frø(42);
  const mobil = window.innerWidth < 768;
  type Kort = { mesh: THREE.Mesh; base: THREE.Vector3; fase: number; rot: THREE.Euler };
  const kort: Kort[] = KORT.slice(0, mobil ? 12 : KORT.length).map((d, i) => {
    const c = tegnKort(d, i);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    const b = mobil ? 1.0 : 0.72;
    const geo = new THREE.PlaneGeometry(b, (b * c.height) / c.width);
    const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 });
    const mesh = new THREE.Mesh(geo, mat);
    // Skall rundt hodet (jevnt fordelt på en kule, strukket i bredden). Kortene vris utover fra hodet,
    // så de på sidene står skrått. Ingen kort over teksten til venstre.
    const n = mobil ? 12 : KORT.length;
    const phi = Math.acos(1 - (2 * (i + 0.5)) / n);
    const theta = i * 2.39996 + r() * 0.4;
    const radius = 1.55 + r() * 0.95;
    const x = Math.max(-0.9, HODE.x + radius * Math.sin(phi) * Math.cos(theta) * 1.3);
    const y = HODE.y + radius * Math.cos(phi) * 0.8;
    const z = radius * Math.sin(phi) * Math.sin(theta) * 0.9;
    const base = new THREE.Vector3(x, y, z);
    const ut = Math.atan2(x - HODE.x, 2.6);
    const rot = new THREE.Euler(-(y - HODE.y) * 0.28 + (r() - 0.5) * 0.3, ut * 1.15 + (r() - 0.5) * 0.35, (r() - 0.5) * 0.3);
    mesh.position.copy(base);
    mesh.rotation.copy(rot);
    gruppe.add(mesh);
    return { mesh, base, fase: r() * Math.PI * 2, rot };
  });

  let fremdrift = 0;
  let aapning = 0;
  let mx = 0;
  let my = 0;
  let kx = 0;
  let ky = 0;
  let synlig = true;
  let kjorer = true;
  let raf = 0;
  const start = performance.now();

  const storrelse = () => {
    const w = lerret.clientWidth;
    const h = lerret.clientHeight;
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    kamera.updateProjectionMatrix();
    bakMat.uniforms.uSkjerm.value.set(w, h);
    bakMat.uniforms.uCelle.value = rutestorrelse(w);
    // Utsnitt: på stående skjerm fyller filmen 86 % av høyden, festet nederst med hodet midt i bildet
    const staaende = w / h < 0.8;
    bakMat.uniforms.uZoom.value = staaende ? 0.86 : 1;
    bakMat.uniforms.uPos.value.set(staaende ? 0.45 : 0.58, staaende ? 0 : 0.5);
    // Steg 1 med samme utsnitt som filmen i steg-seksjonen (object-position)
    bakMat.uniforms.uPosSteg1.value.set(w < 768 ? STEG_UTSNITT_MOBIL[0] / 100 : 0.5, 0.5);
    // Smal skjerm: flytt skyen inn mot midten
    gruppe.scale.setScalar(w / h < 1 ? 0.62 : 1);
    if (w / h < 0.8) gruppe.position.set(-0.45, -0.1, 0);
    else gruppe.position.set(0, 0, 0);
  };
  storrelse();
  const ro = new ResizeObserver(storrelse);
  ro.observe(lerret);

  let musBrukt = false;
  const mus = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    musBrukt = true;
    mx = (e.clientX / window.innerWidth) * 2 - 1;
    my = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", mus, { passive: true });

  const io = new IntersectionObserver((e) => {
    synlig = !!e[0]?.isIntersecting;
    if (synlig && kjorer && !raf) raf = requestAnimationFrame(tegn);
  });
  io.observe(lerret);

  video.addEventListener("loadedmetadata", () => {
    bakMat.uniforms.uKilde.value.set(video.videoWidth || 16, video.videoHeight || 9);
  });

  function tegn() {
    raf = 0;
    if (!synlig || !kjorer) return;
    const t = (performance.now() - start) / 1000;
    // Uten mus (telefon): lyset vandrer sakte av seg selv
    if (!musBrukt) {
      mx = Math.sin(t * 0.35) * 0.6;
      my = Math.cos(t * 0.27) * 0.35;
    }
    kx += (mx - kx) * 0.04;
    ky += (my - ky) * 0.04;
    const p = fremdrift;
    kamera.position.x = kx * 0.35;
    kamera.position.y = -ky * 0.22;
    kamera.position.z = 8 - p * 6.2;
    kamera.lookAt(kx * 0.1, -ky * 0.05, -2);
    const inn = Math.min(1, Math.max(0, (aapning - 0.45) / 0.55));
    kort.forEach((k, i) => {
      const spred = 1 + p * 0.9;
      k.mesh.position.set(
        HODE.x + (k.base.x - HODE.x) * spred,
        HODE.y + (k.base.y - HODE.y) * spred + Math.sin(t * 0.55 + k.fase) * 0.06,
        k.base.z + Math.cos(t * 0.4 + k.fase) * 0.08,
      );
      k.mesh.rotation.set(k.rot.x + Math.sin(t * 0.3 + k.fase) * 0.04, k.rot.y + Math.cos(t * 0.25 + k.fase) * 0.05, k.rot.z);
      // Kort nær kameraet blekner (som uskarphet), og kortene kommer inn ett og ett etter åpningen
      const avstand = kamera.position.z - k.mesh.position.z;
      const naer = Math.min(1, Math.max(0, (avstand - 0.6) / 1.6));
      const forsinket = Math.min(1, Math.max(0, inn * 1.6 - (i / kort.length) * 0.6));
      (k.mesh.material as THREE.MeshBasicMaterial).opacity = naer * forsinket * (1 - Math.min(1, Math.max(0, p - 0.42) / 0.26));
    });
    const fase = heroFaser(p);
    const u = bakMat.uniforms;
    u.uAapning.value = aapning;
    u.uUt.value = fase.ut;
    u.uSteg1Fase.value = fase.steg1;
    u.uDybdeMiks.value = Math.min(1, p / 0.5);
    u.uMus.value.set(kx, ky);
    // Rastret flimrer litt (nytt tilfeldig tall ca. 12 ganger i sekundet), som i referansen
    u.uTilfeldig.value = Math.floor(t * 12) * 0.137;
    renderer.autoClear = false;
    renderer.clear();
    renderer.render(bakScene, bakKamera);
    renderer.render(scene, kamera);
    raf = requestAnimationFrame(tegn);
  }
  raf = requestAnimationFrame(tegn);

  return {
    settFremdrift(p) {
      fremdrift = p;
    },
    settAapning(a) {
      aapning = a;
    },
    stopp() {
      kjorer = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", mus);
      kort.forEach((k) => {
        (k.mesh.material as THREE.MeshBasicMaterial).map?.dispose();
        (k.mesh.material as THREE.Material).dispose();
        k.mesh.geometry.dispose();
      });
      tekstur.dispose();
      steg1.dispose();
      dybder.forEach((d) => d.dispose());
      bakMat.dispose();
      renderer.dispose();
    },
  };
}
