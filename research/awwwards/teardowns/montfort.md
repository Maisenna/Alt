# Montfort — Site of the Month, Jun 2025

- **URL:** https://mont-fort.com/
- **Jury score:** 7.62 overall. Design 7.67, Usability 7.40, Creativity 7.85, Content 7.65.
- **Capture:** valid. "First visual change 14.8 s" is a measurement artefact of a very slow fade; the screenshot shows the hero rendered by ~7 s.
- **What it is:** a corporate site for an energy and commodities trading group.

## First screen
- A full-bleed snowy mountain in mist.
- A thin, widely spaced "MONTFORT" wordmark with a dot logo.
- Nav is almost invisible. Pure atmosphere: no claim and no CTA above the fold.

## Motion (measured)
- **Eases:** GSAP power2.out ×58. Bezier `0.4,0,0.1,1` ×23 and `0.9,0,0.4,1` (a hard in-out) on hover ×9.
- **Durations:** 400 ms ×35.
- **Wheel:** one 400 px tick starts at 114 ms, 50 % at +121 ms and 90 % at +387 ms. Light smoothing via Lenis.
- **Scroll:** 4 fade reveals, ~251 px, start at 97 % of viewport height. 19 elements move with the page.
- **Cursor follower:** t50 **159 ms**, t90 457 ms, end error 7 px. The fastest initial response measured, with a long settling tail.
- **Transition:** /trading/ changes the URL after 711 ms and settles at **≈1.2 s**.

## Type, colour, imagery
- **Type:** Century Gothic (5,752 chars). H2 is 50 px uppercase tracked +2.24 px; labels are 12 px uppercase tracked +0.4–0.48 px. A geometric, airy, corporate look.
- **Palette:** white, steel blue 45,98,140, and mist 129,160,187.
- **Imagery:** landscape and mountain WebGL/photography, only 604 KB of images.

## Works
- A light image budget for a photographic site.
- A 1.2 s transition settle.
- The cursor follower responds fast.

## Doesn't
- **LCP 2,930 ms on desktop.** The hero arrives late.
- **36 of 60 text samples are low-contrast** (white text over a white or misty photo).
- 4 of 12 tab stops (the buttons) have no visible focus.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 2.49 s (good); INP 490 ms (needs improvement); CLS 0 (good).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/montfort.txt`, `../data/visual_notes.md`.
