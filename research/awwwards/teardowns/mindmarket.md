# Mindmarket — Site of the Month, Dec 2025

- **URL:** https://mindmarket.com/
- **Jury score:** 7.85 overall. Design **8.09**, Usability 7.48, Creativity 7.95, Content 7.75.
- **Capture:** valid.
- **What it is:** a consumer-insights / market-research agency. The most "normal business" Site of the Month in the sample.

## First screen
- Saturated lime green.
- A very large, tight black grotesk: "Real human insights".
- A playful flat illustration of colourful characters bursting up from the bottom.
- A standard mega-menu (Services / Methodology / Sectors / Strategy / Pricing) and a pill "Get a quote" CTA.
- A cookie banner.

## Motion (measured)
- **Ambient:** 3 s `-webkit-mask-position` loops ×2 (masked shimmer) and Rive canvases (14 on mobile) for the characters.
- **Eases:** `0.5,0,0,1` ×3 and links `transform 0.2s cubic-bezier(0.5,0,0,1)`. A snappy out-curve.
- **Hover:** 400 ms `0.17,0.67,0.3,1.33` (overshoot) ×3.
- **Scroll sampling** (2,880 px):
  - **13 fade reveals, ~239 px, start at 92 % of viewport height.**
  - Layered parallax at four speeds: 8 slower, 3 mid, 14 with the page, **17 faster than the page (1.1–1.5×)**.
  - 7 pinned.
- **Wheel:** smoothing (Lenis); motion starts 1.47 s after the tick in the lab sample, a sampling artefact at 4 fps.
- **Transition:** Swup. /services changes the URL after **853 ms** and settles at **≈3.5 s**.

## Type, colour, imagery
- **Type:** Inter only. H1 is **139.7 px, weight 500, line-height 0.95, −8.38 px tracking** (−6 %). Body is 29.75 px with −1.79 px tracking.
  - One free typeface, used confidently through its size and tracking.
- **Palette:**
  - cream 245,241,228
  - **lime 142,212,98**
  - yellow 245,226,17
  - coral 255,112,93
  - charcoal 44,46,42
- **Imagery:** flat vector characters (Rive), 92 images, all with alt text.

## Works
- **The lightest site in the sample:** JS 334 KB, images 220 KB, 0 long tasks, LCP 243 ms, CLS 0.002.
- Every one of the 12 tab stops is focus-visible.
- Mobile: 0 of 230 text samples are under 12 px.
- It proves that a conversion-shaped page (mega-menu, quote CTA) can win Site of the Month on design: 8.09.

## Doesn't
- An 853 ms delay before the URL even changes on navigation.
- Low contrast on 6 of 60 samples (white on lime).

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 1.97 s (good); INP 162 ms (good); CLS 0 (good).
- Overall, the site **passes** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/mindmarket.txt`, `../data/visual_notes.md`.
