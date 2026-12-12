# Outfit (hellohello) — e-commerce, SOTD May 2026

- **URL:** https://outfit.hellohello.is/
- **Jury score:** 7.37 overall. Design 7.63, Usability 7.25, Creativity 7.03, Content 7.39.
- **Capture:** valid, including Lighthouse (mobile lab).
- **What it is:** a fashion shop (or studio demo shop) by the hellohello agency.

## First screen
- A giant red "OUTFIT®" wordmark on beige.
- **Product photos start straight under the fold** (person, cap, sweater, bag).
- Shop / Bag(0) top right.
- Brand and product share the first screen.

## Motion (measured)
- **Eases:** `0.87,0,0.13,1` (expo in-out) ×16, `0.8,-0.01,0.34,1.01` ×10 and `0.76,0,0.24,1` ×6.
  - Live intro: opacity + transform over **2,000 ms** with `cubic-bezier(0.19,1,0.22,1)`, delayed 500 ms.
- **Scroll:** 13 clip reveals and 6 scale animations; motion energy 5.49, the highest in the sample. Images unmask as you scroll.
- **Hover:** 500 ms `cubic-bezier(0.83,0,0.17,1)`.
- **Transition:** /bag changes the URL after 1,324 ms and settles at ≈4.3 s.

## Type, colour, imagery
- **Type:** one custom face, mostly 12–24 px, with an 86 px and 184 px wordmark.
- **Palette:** beige 237,228,221, **signal red 255,0,1** and black.
- **Imagery:** studio product photos on neutral grounds; 32 images, all with alt text, 396 KB in total.

## Lighthouse (mobile lab)
- **Perf 86, a11y 96, best practices 100, SEO 100.**
- FCP 952 ms, LCP 4,068 ms, TBT 124 ms, CLS 0. 761 KB in total.

## Works
- **The best-performing shop:** light (1.0 MB JS, 396 KB images) and accessible (96).
- Motion is used *on product images* (clip reveals), so motion sells the product.
- All 12 tab stops are focus-visible.

## Doesn't
- **31 of 33 text samples are low-contrast** (red or grey on beige).
- 1.3 s before the URL changes when going to the bag, which slows checkout.
- Mobile LCP 4.07 s.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 2.73 s (needs improvement); CLS 0 (good).
- Overall, the site no overall verdict (a metric is missing).
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/outfit.txt`, `../data/visual_notes.md`.
