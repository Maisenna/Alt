# Floema — Site of the Month, May 2026

- **URL:** https://www.floema.com/en
- **Jury score:** 7.65 overall. Design 7.77, Usability 7.38, Creativity 7.82, Content 7.64.
- **Capture:** valid. It was re-run after the stdin bug, which had started the first run with an empty URL.
- **What it is:** a manufacturer of urban furniture (benches, bins, signage). The site is a catalogue that works as a brand site.

## First screen
- An off-white field with ~20 small cut-out product photos scattered at different sizes and depths.
- One centred line: "Spaces for people, made for life."
- The products float as a parallax field, so **the catalogue itself is the hero**.

## Motion (measured)
- **Eases:** `cubic-bezier(0.19,1,0.22,1)` (expo-out) appears **×70** in the bundle, the clearest "house ease" in the sample.
  - Also power2.out ×36, circ.out ×23 and expo.out ×19 (GSAP names).
  - Springy extras: `0.34,1.56,0.64,1` ×6 and `0.12,1.2,0.16,2.35` ×4.
- **Durations:** 500 ms ×46 is the house duration.
- **Scroll sampling** (7,060 px travelled, native scroll):
  - **43 pinned** elements and 44 elements moving slower than the page.
  - **22 fade reveals** starting at **88 % of viewport height**. The reveal distance is long (~4,920 px) because items are tied to long pinned sections.
  - 5 clip reveals.
- **Wheel:** one 400 px tick moves 400 px. Motion starts at 141 ms, reaches 50 % at +62 ms and 90 % at +349 ms. This is a light smoothing, not heavy scroll-jacking.
- **Page transition:** clicking /en/products changes the URL after **106 ms** and settles at **≈2.9 s**.
- **Hover:** 500 ms `cubic-bezier(0.075,0.82,0.165,1)` ×6.

## Type, colour, imagery
- **Type:** Zimula for display at 57 px, line-height 1.05 and −2.29 px tracking. Body is sans-serif 15 px with line-height 1.6.
- **Palette:**
  - paper 242,239,234
  - ink 36,31,33
  - **acid yellow 233,231,120** (accent)
  - warm grey 152,143,139
- **Imagery:** clean product cut-outs, 65 images, all with alt text. 3 canvases (Rive or WebGL).

## Works
- The hero turns a dull B2B catalogue into play. The products are the decoration.
- Mobile: 0 of 131 text samples under 12 px, LCP 167 ms, CLS 0.
- Every image has alt text.

## Doesn't
- **7.0 MB of JS** and 384 requests for a catalogue.
- Low-contrast text: 12 of 35 samples.
- Keyboard: 4 of 12 tab stops have no visible focus, including inputs.
- A 2.9 s transition to the product list.

## Field data (CrUX)
- Chrome UX Report has no data for this site: too little real Chrome traffic.

## Evidence
- `../data/summaries/floema.txt`, `../data/visual_notes.md`.
