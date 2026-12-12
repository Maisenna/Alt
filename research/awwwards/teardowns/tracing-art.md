# Tracing Art (Getty) — Site of the Month, Jul 2025

- **URL:** https://www.getty.edu/tracingart/
- **Jury score:** 7.68 overall. Design 7.83, Usability 7.25, Creativity 7.83, Content **8.09**.
- **Capture:** valid, but the watchdog fired. Scroll travel read 0 px even though scroll is native, which suggests a fixed scroller container (document height 81,450 px).
- **What it is:** a digital story about the Getty Provenance Index and how art ownership is traced.

## First screen
- A white field.
- A serif headline, "Here's how the Getty Provenance Index…".
- Artwork thumbnails float around it at different sizes.
- A "Scroll down" pill.
- Scholarly content treated like a scattered archive.

## Motion (measured)
- **Intro:** the first visual change happens at **5.2 s**. The site shows nothing new for 5 seconds after the load event (1.1 s).
- **Eases:** GSAP power2.inOut ×29, power2.out ×17, power3.out ×13 and sine.out ×9. Bezier `0.25,0.46,0.45,0.94` ×8.
- **Hover:** 800 ms `cubic-bezier(0.215,0.61,0.355,1)` (cubic-out).
- **Scroll:** 7 fade reveals starting at 76 % of viewport height and **7 scale animations** (artworks zoom as you go).
- **Transition:** /research/provenance settles at **≈4.0 s**.

## Type, colour, imagery
- **Type:** Bardford (serif) for display at 72 px (−2.16 px tracking) and 54 px; Graphik sans for 12.6 px labels.
- **Palette:** pure white and black with a 20 % grey.
- **Imagery:** museum artwork reproductions; 17 images, **5 without alt text** (artwork, where alt matters most).

## Works
- The content is primary (8.09). A serious archive becomes a narrative.
- Monochrome UI lets the artworks provide all the colour.

## Doesn't
- 5 s before the first visual change.
- **0 of 12 tab stops show a visible focus** (all buttons).
- Mobile: 21 of 150 text samples are under 12 px and 8 of 26 tap targets are tiny.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- CLS 0 (good).
- Overall, the site no overall verdict (a metric is missing).
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/tracing-art.txt`, `../data/visual_notes.md`.
