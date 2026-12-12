# Anime.js — Site of the Month, May 2025

- **URL:** https://animejs.com/
- **Jury score:** 7.62 overall. Design 7.63, Usability 7.51, Creativity 7.75, Content 7.63.
- **Capture:** valid.
- **What it is:** the homepage of the Anime.js animation library (v4). The product demonstrates itself.

## First screen
- Dark UI with the line "Animation engine for the web."
- An animated rainbow-ring / diamond demo in the hero.

## Motion (measured)
- **Engine:** Anime.js drives WAAPI directly: `W|1500ms|linear|transform` ×4 plus `opacity` ×4. There is no GSAP on the page.
- **Background loops:** extremely slow (205–257 s) linear spins.
- **Scroll:** 15 pinned demo sections in a 20,587 px page.
- **Links:** `color 0.125s ease-out` ×101. Instant-feeling hover.
- **Transition:** /editor is a full page load (spa = false). The URL changes after 4.5 s and settles at ≈7.6 s.

## Type, colour, imagery
- **Type:** a mono face (3,640 chars) and DIN, everything 12 px uppercase (+0.12 px tracking). A developer-tool aesthetic.
- **Palette:** near-black 29,28,27 and **cyan 51,179,241**; colours are written in `oklab()`.
- **Imagery:** code samples and live demos; 180 images, all with alt text.

## Works
- **Show, don't tell:** every section is a working demo of the API.
- No layout shift (CLS 0 on desktop, 0.007 on mobile).

## Doesn't
- **60 of 60 text samples are low-contrast**, the worst in the sample (grey on near-black).
- **LCP 3.9 s on desktop and 5.4 s on mobile.**
- Mobile: 13 of 72 tap targets are tiny.
- Keyboard: 6 of 12 tab stops have no visible focus.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 3.73 s (needs improvement); INP 190 ms (good); CLS 0 (good).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/anime-js.txt`, `../data/visual_notes.md`.
