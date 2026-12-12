// Pikselsveipet: et bånd av grove, runde rasterpunkter som går gjennom bildet etter dybde.
// Nære deler (lyse i dybdekartet) passeres først. Inne i båndet er bildet store, fargede ruter,
// mot kantene blir det mørke, runde hull som vokser til ruten er borte. Fargekanalene er litt forskjøvet.
// Egen kode. Dybdekartene er laget fra våre egne filmer (public/video/*-dybde.webp).

export const PIKSEL_GLSL = /* glsl */ `
// Som object-fit: cover med object-position. pos er i uv (y nedenfra). zoom < 1 viser mer enn cover.
vec2 dekk(vec2 uv, vec2 flate, vec2 kilde, vec2 pos, float zoom) {
  float fa = flate.x / flate.y;
  float ka = kilde.x / kilde.y;
  vec2 s = fa > ka ? vec2(1.0, ka / fa) : vec2(fa / ka, 1.0);
  return (uv - pos) * (s / zoom) + pos;
}

float pkHash(vec2 p) {
  return fract(sin(dot(p, vec2(41.37, 289.11))) * 43758.5453);
}

vec3 pkMetning(vec3 c, float m) {
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  return mix(vec3(l), c, m);
}

// Terskelen sveiper fra 1.2 (ingenting passert) til -0.15 (alt passert). Motivet ligger mellom ca. 0.3 og 1,
// så båndet bruker mesteparten av tiden på det.
float pkTerskel(float t) {
  return mix(1.2, -0.15, t);
}

// Hvor sterkt båndet er ved dybden d. Bakgrunnen (nesten svart i dybdekartet) får aldri bånd.
float pkBaand(float d, float t) {
  return smoothstep(0.3, 0.0, abs(d - pkTerskel(t))) * step(0.12, d);
}

// Rutenettet i skjermpiksler: celle = rutestørrelse i px.
vec2 pkCeller(vec2 skjerm, float celle) {
  return skjerm / celle;
}

// Midten av ruten uv ligger i (for dybde og farge), og avstanden fra midten (0 i midten, ~1.41 i hjørnet).
vec2 pkMidt(vec2 uv, vec2 celler) {
  return (floor(uv * celler) + 0.5) / celler;
}
float pkAvstand(vec2 uv, vec2 celler) {
  return length(fract(uv * celler) - 0.5) * 2.0;
}

// Selve rasterbåndet. Bildet tegnes med samme utsnitt som filmen (flate, kilde, pos, zoom).
// e = båndstyrke i ruten (0–1). stoey forskyver fargekanalene litt. tone = varm grunnfarge.
vec4 pkRaster(sampler2D bilde, vec2 uv, vec2 celler, float e, float stoey, vec3 tone,
              vec2 flate, vec2 kilde, vec2 pos, float zoom) {
  vec4 sum = vec4(0.0);
  float inv = 1.0 - e;
  for (int k = 0; k < 3; k++) {
    vec2 u = uv + vec2(0.0, 0.0045 * float(k) * stoey);
    vec2 m = pkMidt(u, celler);
    float r = pkAvstand(u, celler);
    vec3 f = pkMetning(texture2D(bilde, dekk(m, flate, kilde, pos, zoom)).rgb, 1.5);
    float l = dot(f, vec3(0.333));
    f = mix(f, tone * (0.3 + l * 1.5), 0.55);
    float dekning = smoothstep(1.4 * inv, 2.3 * inv + 0.001, r);
    if (k == 0) { sum.r = f.r * dekning; sum.a = dekning; }
    else if (k == 1) sum.g = f.g * dekning;
    else sum.b = f.b * dekning;
  }
  return sum;
}
`;

/** Rutestørrelse i CSS-piksler, omtrent som referansen (grovere på PC). */
export function rutestorrelse(bredde: number): number {
  return bredde < 768 ? 22 : 26;
}

/** Utsnitt av hver stegfilm på smal skjerm (object-position x i prosent), så motivet står midt i bildet. */
export const STEG_UTSNITT_MOBIL = [80, 80, 42];
