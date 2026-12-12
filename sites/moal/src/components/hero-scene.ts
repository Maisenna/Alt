// Hero-scenen: filmen av personen som bakgrunn (spoles med rullingen) med prikkraster,
// og en sky av svevende app-kort i 3D rundt hodet. Egen kode og egne kort; ingen filer fra referansen.
import * as THREE from "three";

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

// Video med «cover», prikkraster i mellomtonene og en radiell åpning fra midten (overgang fra lasteskjermen).
const BAK_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uVideo;
uniform vec2 uSkjerm;
uniform vec2 uKilde;
uniform float uAapning;
uniform float uMork;
uniform float uDpr;
void main() {
  float sk = uSkjerm.x / uSkjerm.y;
  float kk = uKilde.x / uKilde.y;
  vec2 uv = vUv;
  float topp = 1.0;
  if (sk > kk) { uv.y = (uv.y - 0.5) * (kk / sk) + 0.5; }
  else if (sk > 0.8) { uv.x = (uv.x - 0.5) * (sk / kk) + 0.5; uv.x += 0.08 * (1.0 - sk / kk); }
  else {
    // Stående skjerm: filmen fyller 78 % av høyden, festet nederst og sentrert på personen
    float hf = 0.78;
    uv.y = vUv.y / hf;
    uv.x = 0.52 + (vUv.x - 0.5) / (hf * kk / sk);
    topp = 1.0 - smoothstep(0.82, 1.0, uv.y);
    uv = clamp(uv, 0.0, 1.0);
  }
  vec3 f = texture2D(uVideo, uv).rgb * topp;
  float lum = dot(f, vec3(0.299, 0.587, 0.114));
  // prikkraster i skjermpiksler
  float celle = 5.0 * uDpr;
  vec2 p = mod(gl_FragCoord.xy, celle) - celle * 0.5;
  float r = length(p) / (celle * 0.5);
  float prikk = smoothstep(sqrt(lum) * 1.05, sqrt(lum) * 1.05 - 0.25, r);
  float maske = smoothstep(0.05, 0.25, lum) * (1.0 - smoothstep(0.55, 0.9, lum));
  vec3 rast = vec3(prikk) * vec3(0.95, 0.96, 0.97) * (0.55 + lum * 0.6);
  f = mix(f, max(f * 0.65, rast * f * 1.6), maske * 0.38);
  // åpning fra midten
  vec2 q = (vUv - 0.5) * vec2(sk, 1.0);
  float d = length(q);
  float rad = uAapning * 1.25;
  float kant = smoothstep(rad, rad - 0.08, d);
  float glod = smoothstep(rad - 0.08, rad, d) * smoothstep(rad + 0.02, rad, d) * step(0.001, uAapning) * (1.0 - uAapning);
  f = f * kant + vec3(glod * 0.6);
  f *= 1.0 - uMork;
  gl_FragColor = vec4(f, 1.0);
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
  const tekstur = new THREE.VideoTexture(video);
  tekstur.colorSpace = THREE.SRGBColorSpace;
  tekstur.minFilter = THREE.LinearFilter;
  const bakMat = new THREE.ShaderMaterial({
    vertexShader: BAK_VERT,
    fragmentShader: BAK_FRAG,
    uniforms: {
      uVideo: { value: tekstur },
      uSkjerm: { value: new THREE.Vector2(1, 1) },
      uKilde: { value: new THREE.Vector2(16, 9) },
      uAapning: { value: 0 },
      uMork: { value: 0 },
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
    // Smal skjerm: flytt skyen inn mot midten
    gruppe.scale.setScalar(w / h < 1 ? 0.62 : 1);
    if (w / h < 0.8) gruppe.position.set(-0.45, -0.1, 0);
    else gruppe.position.set(0, 0, 0);
  };
  storrelse();
  const ro = new ResizeObserver(storrelse);
  ro.observe(lerret);

  const mus = (e: PointerEvent) => {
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
      (k.mesh.material as THREE.MeshBasicMaterial).opacity = naer * forsinket * (1 - Math.max(0, p - 0.82) / 0.18);
    });
    bakMat.uniforms.uAapning.value = aapning;
    bakMat.uniforms.uMork.value = Math.max(0, p - 0.8) / 0.2;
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
      bakMat.dispose();
      renderer.dispose();
    },
  };
}
