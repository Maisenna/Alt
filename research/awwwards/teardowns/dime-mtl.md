# Dime MTL — e-commerce, SOTD Jan 2026

- **URL:** https://dimemtl.com/
- **Jury score:** 7.19 overall, the lowest in the sample. Design 7.35, Usability 7.09, Creativity 6.94, Content 7.33.
- **Capture:** valid, including Lighthouse. Native scroll travel read 0 on desktop (a custom scroller).
- **What it is:** a Montréal skate and streetwear brand (Shopify), featuring a Montréal Canadiens collaboration.

## First screen
- A dark hero photo and "Dime x Montréal Canadiens" in Instrument Serif.
- A **shipping-location modal blocks the right third** of the first screen.

## Motion (measured)
- **House ease:** `cubic-bezier(0.32,0.94,0.6,1)` ×81. Links use `color 0.4s` + `background-size 0.4s` with it ×62 (an underline-grow hover).
- **Ambient:** SVG stroke-dash loops at 2 s and 1,280 ms transform loops.
- **Transition:** /pages/privacy-policy settles at **≈9.7 s**.

## Type, colour, imagery
- **Type:** Instrument Serif 80 px (H1) and 40 px. Habitus 12 px weight 300 for UI. A serif-and-light-sans fashion pairing.
- **Palette:** white, black and grey 118,118,118.
- **Imagery:** campaign photography; 11 images.

## Lighthouse (mobile lab)
- **Perf 66**, a11y 86, best practices 75, SEO 92.
- FCP 1,825 ms, **LCP 10,188 ms**, TBT 238 ms, CLS 0.005. 3.1 MB.

## Works
- One house ease used consistently.
- All 12 tab stops (buttons) are focus-visible.

## Doesn't
- **The modal covers the hero on first visit.**
- Mobile LCP 10.2 s. 43 of 130 mobile text samples are under 12 px and 12 of 61 tap targets are tiny.
- Low contrast: 16 of 29 samples.

## Evidence
- `../data/summaries/dime-mtl.txt`, `../data/visual_notes.md`.
