# Shopify Editions Winter '26 "The Renaissance Edition" — Site of the Month, Feb 2026

- **URL:** https://www.shopify.com/editions/winter2026
- **Jury score:** 7.92 overall. Design 8.03, Usability 7.51, Creativity 8.24, Content 8.09.
- **Capture:** valid. The header slug in the summary file is truncated; the URL is correct.
- **What it is:** Shopify's twice-yearly product changelog, "150+ product updates", staged as a Renaissance book.

## First screen
- A black field with a faint grid.
- One small framed card: "The Ren///ssance Edition — A new world of commerce. 150+ product updates".
- A numbered index (Sidekick, Agentic, Online, Retail, …) laid out like a book's table of contents.

## Motion (measured)
- **House ease:** back-out `cubic-bezier(0.34,1.56,0.64,1)` appears **×47** in the bundle.
  - Live as WAAPI transitions: `400ms … transform` ×19, and links `transform 0.5s` with the same curve ×20.
  - A small overshoot ("pop") on every card and button.
- **SVG line drawing:** `strokeDashoffset` 3 s ×21 with `0.34,0.22,0.47,0.84`, plus a 4 s stroke loop ×21. Engraving-style lines draw themselves.
- **Smooth scroll:** Lenis `duration: 1`.
- **Scroll sampling:** 12 pinned and 5 horizontal in a **54,949 px** page.
- **Other libraries:** Rive, React Three Fiber and Theatre in the bundle.
- **Transition:** going to /editions/fall2026 settles at **≈10.7 s**, the slowest settle measured.
- **Reduced motion:** 64 vs 57 WAAPI animations, so reduced motion does *not* reduce them. There are 11 reduced-motion rules in the code.

## Type, colour, imagery
- **Type:** Neue Montreal (30,272 chars), a 14 px running size and 194 px display. HW Cigars as the "Renaissance" display face (2,944 chars).
- **Palette:** parchment 247,247,238, black, and olive-greys 92,92,78 and 41,41,25.
- **Imagery:** 345 images, all with alt text, and 12 videos.

## Works
- It turns a changelog (very low-interest content) into something people browse. Content scored 8.09.
- Every tab stop is focus-visible.
- Alt text on all 345 images.

## Doesn't
- **34 of 60 text samples are low-contrast** (olive on parchment).
- Mobile LCP 2,067 ms and CLS 0.123.
- 3.6 s of long tasks.
- A 10.7 s settle between editions.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 6.51 s (poor); INP 713 ms (poor); CLS 0 (good).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/the-renaissance-edition.txt`, `../data/visual_notes.md`.
