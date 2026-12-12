# Ponpon Mania — Site of the Month, Oct 2025

- **URL:** https://ponpon-mania.com/
- **Jury score:** 7.64 overall. Design 7.76, Usability **7.12**, Creativity 8.12, Content 7.78.
- **Capture:** valid. It is an interactive comic with no page scroll (document height 900 px).
- **What it is:** an interactive web comic by Justine Soulié and Patrick Heng.

## First screen
- A saturated purple/orange/pink cartoon illustration with sheep and dinosaur characters.
- One "read now" pill and a cookie bar.
- The illustration is the interface; there is almost no type.

## Motion (measured)
- **Eases:** **elastic.out ×159**, the most elastic easing in the sample. Also power2.out ×91, cubic.out ×68 and expo.out ×36.
  - Characters wobble and bounce like jelly.
- **Physics:** Matter.js.
- **Intro:** motion continues to **14.3 s**. Long tasks total **8.9 s**, the worst in the sample (lab, software GL).
- **Transition:** /chapters changes the URL after **104 ms** and settles at **≈3.9 s**.

## Type, colour, imagery
- **Type:** Libre Franklin, with the H1 at 7.8 px. Text is nearly absent.
- **Palette:** blush 254,236,227 on near-black 23,23,23; the colour lives in the canvas art.
- **Imagery:** all hand-drawn and rendered in canvas.

## Works
- Creativity 8.12: bouncy, physics-driven characters make reading a comic feel alive.
- LCP 369 ms; buttons are focus-visible.

## Doesn't
- **8.9 s of long tasks.** On a mid-range phone this is a stutter fest.
- `lang` is empty.
- Usability 7.12 is the lowest Site of the Month score in the sample.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 5.53 s (poor); INP 308 ms (needs improvement); CLS 0.01 (good).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/ponpon-mania.txt`, `../data/visual_notes.md`.
