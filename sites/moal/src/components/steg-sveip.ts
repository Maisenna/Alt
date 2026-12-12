// Pikselsveipet mellom stegene: tegner første bilde i det nye steget oppå det forrige mens pikselbåndet går gjennom
// bildet etter dybde. Nære deler (hender, telefon, ratt) kommer først, bakgrunnen sist. Egen kode.
import * as THREE from "three";
import { PIKSEL_GLSL, rutestorrelse } from "./piksel";

export type StegSveiper = {
  /** inn = steget som sveipes inn (-1 = ingen overgang), s = fremdrift 0–1 */
  tegn: (inn: number, s: number) => void;
  stopp: () => void;
};

const VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
uniform sampler2D uFilm;
uniform sampler2D uDybde;
uniform vec2 uSkjerm;
uniform vec2 uKilde;
uniform vec2 uPos;
uniform float uS;
uniform float uCelle;
uniform float uTilfeldig;
${PIKSEL_GLSL}
void main() {
  vec2 celler = pkCeller(uSkjerm, uCelle);
  vec2 midt = pkMidt(vUv, celler);
  float dP = texture2D(uDybde, dekk(midt, uSkjerm, uKilde, uPos, 1.0)).r;
  float vis = step(pkTerskel(uS), dP);
  vec3 f = texture2D(uFilm, dekk(vUv, uSkjerm, uKilde, uPos, 1.0)).rgb;
  float e = pkBaand(dP, uS) * (1.0 - step(0.999, uS));
  float stoey = pow(pkHash(floor(vUv * celler / 4.0) + uTilfeldig), 2.0) * 2.0;
  vec4 r = pkRaster(uFilm, vUv, celler, e, stoey, vec3(0.86, 0.62, 0.46), uSkjerm, uKilde, uPos, 1.0);
  vec3 col = r.rgb + f * vis * (1.0 - r.a);
  float a = max(vis, r.a);
  gl_FragColor = vec4(a > 0.0 ? col / a : vec3(0.0), a);
}
`;

export function lagStegSveip(lerret: HTMLCanvasElement, filmer: unknown[], utsnittMobil: number[]): StegSveiper | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: lerret, alpha: true, premultipliedAlpha: false, antialias: false });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const laster = new THREE.TextureLoader();
  const dybder = filmer.map((_, i) => {
    const t = laster.load(`/video/steg-${i + 1}-dybde.webp`);
    t.colorSpace = THREE.NoColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    return t;
  });
  // Første bilde i hvert steg (filmen starter på det når sveipet er ferdig)
  const smal = window.innerWidth < 768;
  const teksturer = filmer.map((_, i) => {
    const t = laster.load(`/video/steg-${i + 1}-plakat${smal ? "-854" : ""}.avif`);
    t.colorSpace = THREE.NoColorSpace;
    t.minFilter = THREE.LinearFilter;
    t.generateMipmaps = false;
    return t;
  });

  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uFilm: { value: null },
      uDybde: { value: null },
      uSkjerm: { value: new THREE.Vector2(1, 1) },
      uKilde: { value: new THREE.Vector2(16, 9) },
      uPos: { value: new THREE.Vector2(0.5, 0.5) },
      uS: { value: 0 },
      uCelle: { value: 26 },
      uTilfeldig: { value: 0 },
    },
  });
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  const kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // Størrelsen settes bare når lerretet faktisk tegner. Rammen krymper hvert bilde i siste overgang,
  // og setSize på hvert bilde bygger tegneflaten på nytt hver gang.
  let w = 1;
  let h = 1;
  let maalt = true;
  const storrelse = () => {
    const nw = lerret.clientWidth || 1;
    const nh = lerret.clientHeight || 1;
    if (nw === w && nh === h) return;
    w = nw;
    h = nh;
    renderer.setSize(w, h, false);
    mat.uniforms.uSkjerm.value.set(w, h);
    mat.uniforms.uCelle.value = rutestorrelse(w);
  };
  storrelse();
  const ro = new ResizeObserver(() => {
    maalt = false;
  });
  ro.observe(lerret);

  let tomt = true;
  const start = performance.now();
  return {
    tegn(inn, s) {
      const tekstur = inn >= 0 ? teksturer[inn] : null;
      if (!tekstur || !tekstur.image) {
        if (!tomt) {
          renderer.clear();
          tomt = true;
        }
        return;
      }
      if (!maalt) {
        storrelse();
        maalt = true;
      }
      const u = mat.uniforms;
      u.uFilm.value = tekstur;
      u.uDybde.value = dybder[inn];
      u.uKilde.value.set(16, 9);
      u.uPos.value.set(w < 768 ? (utsnittMobil[inn] ?? 50) / 100 : 0.5, 0.5);
      u.uS.value = s;
      u.uTilfeldig.value = Math.floor(((performance.now() - start) / 1000) * 12) * 0.137;
      renderer.render(scene, kamera);
      tomt = false;
    },
    stopp() {
      ro.disconnect();
      teksturer.forEach((t) => t.dispose());
      dybder.forEach((t) => t.dispose());
      mat.dispose();
      renderer.dispose();
    },
  };
}
