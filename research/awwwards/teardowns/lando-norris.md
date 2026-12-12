# Lando Norris — Site of the Month, Nov 2025

- **URL:** https://landonorris.com/
- **Jury score:** **8.18** overall, the highest in the sample. Design 8.12, Usability 7.90, Creativity **8.71**, Content 8.18.
- **Capture:** valid.
- **What it is:** the personal site of a McLaren F1 driver, with a store.

## First screen
- At ~7 s it is mostly black: a tiny monogram.
- A **neon-lime STORE button** top right. Commerce is one click away even during the intro.

## Motion (measured)
- **Intro:** motion continues to **12.5 s** (WebGL helmet and scene). Long tasks total 3.4 s.
- **Smooth scroll:** Lenis `lerp: 0.1`.
- **Eases:** power2.out ×36, power2.inOut ×15, expo.inOut ×12 and power3.out ×10.
  - Links use a slow 0.75 s `cubic-bezier(0.65,0.05,0,1)` for colour and border. Even hover colour feels "engineered".
- **Scroll sampling:** a short, punchy page (1,320 px sampled) with 3 pinned elements and layered parallax (3 slow, 5 mid).
- **Canvases:** 4 large canvases on desktop and **21 on mobile**.
- **Reduced motion:** 0 WAAPI animations in the normal run vs 7 in the reduced-motion run. That is most likely a timing difference, and there is no evidence that motion is reduced. There is 1 reduced-motion rule in the code.

## Type, colour, imagery
- **Type:** Mona Sans Variable for body (16.7 px). **Brier** for display: 97.5 px, bold, line-height 0.81, uppercase, −2.9 px tracking. A racing-poster condensed feel.
- **Palette:**
  - olive-black 40,44,32
  - off-white 244,244,237
  - acid lime 210,255,0 (McLaren papaya avoided; personal brand lime)
  - moss 178,199,58
- **Imagery:** 133 images, all with alt text. Helmet designs, race photography.

## Works
- **The top-scoring site keeps commerce visible during spectacle.** STORE is always on screen.
- LCP 207 ms on desktop and 129 ms on mobile. CLS 0.
- 11 of 12 tab stops are focus-visible.

## Doesn't
- Low contrast: 4 of 5 samples.
- Mobile: 10 of 25 tap targets are tiny.
- A 12.5 s intro and 3.4 s of long tasks on desktop (lab).

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 1.69 s (good); INP 335 ms (needs improvement); CLS 0 (good).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/lando-norris.txt`, `../data/visual_notes.md`.
