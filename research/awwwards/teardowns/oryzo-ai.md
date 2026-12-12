# Oryzo (by Lusion) — Site of the Month, Apr 2026

- **URL:** https://oryzo.ai/
- **Jury score:** 7.86 overall. Design 7.90, Usability 7.51, Creativity **8.35**, Content 7.76.
- **Capture:** valid. The capture watchdog fired late in the run (`err: watchdog`), so some later fields may be incomplete.
- **What it is:** a deadpan, premium "AI product launch" for a **cork coaster**. The joke is the content strategy. Made by the studio Lusion.

## First screen
- A photoreal tabletop scene: a green cutting mat with ruler marks, a pencil, a box-cutter and a paper clip.
- The coaster is the hero.
- A huge, rounded, heavy "ORYZO" sits top left.
- A frosted-glass card reads "Designed by Lusion…".
- A video thumbnail and a "scroll to continue" cue.

## Motion (measured)
- **Load:** the load event fires at 3.5 s; motion continues to **9.5 s**.
- **Long tasks total 7.6 s** on desktop (software GL inflates this).
- **Scroll sampling:** 30 pinned elements in a 49,967 px document, the longest page in the sample. A WebGL story is driven by scroll.
- **Eases:** overshoot curves — `0.18,0.89,0.32,1.2` ×3, `0.34,1.2,0.64,1`, `0.17,0.88,0.32,1.28` — plus an anticipation curve `0.3,0,0.66,-0.3`.
  - These are "product bounce" easings, matching the playful tone.
- **CSS durations:** 250 ms ×50 and 200 ms ×35. Micro-interactions are fast; the spectacle is in WebGL.

## Type, colour, imagery
- **Type:** Halyard Display Variable for everything. H1 is 123 px at line-height 0.9; one glyph run is set at 410 px. Literata serif for 27 chars.
- **Palette:**
  - espresso 16,9,4
  - cream 255,237,215
  - sand 246,224,198
  - olive 68,82,49
- **Imagery:** rendered 3D product (6 canvases on mobile), 7.8 MB of images and 6.5 MB of media.

## Works
- The concept: high craft applied to a trivial object makes people share it. Creativity scored 8.35.
- LCP 422 ms on desktop because the HTML/CSS layer paints first while WebGL loads.

## Doesn't
- **17 of 18 images have no alt text.**
- 7.6 s of main-thread blocking (lab, software GL) and a 3.5 s load event.
- Input fields have no visible focus.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 7.54 s (poor); INP 479 ms (needs improvement); CLS 0 (good).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/oryzo-ai.txt`, `../data/visual_notes.md`.
