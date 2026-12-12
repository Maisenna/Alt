# Dropbox Brand Guidelines — Site of the Month, Feb 2025

- **URL:** https://brand.dropbox.com/
- **Jury score:** 7.67 overall. Design 7.67, Usability 7.56, Creativity 7.75, Content 7.88.
- **Capture:** valid. LCP read as 0 (no LCP candidate was reported).
- **What it is:** Dropbox's public brand guidelines.

## First screen
- A white grid of hairline cells.
- One blue Sharp Grotesk intro line.
- A brand-guidelines site that makes the grid itself the visual idea.

## Motion (measured)
- **Eases:** `0.4,0,0.6,1` ×66, `0,0,0.4,1` ×24 and `0.5,0,1,1` ×22. Live transitions use `cubic-bezier(0.2,0,0.3,1)` at 1.5–1.6 s.
  - Slow, deliberate, "documentation" pacing.
- **Staggered fades:** 32 elements fade over 1,500 ms with a 1,250 ms delay.
- **Reduced motion:** **23 reduced-motion rules**, the most in the sample.
- **Transition:** /iconography is a full page load that settles at ≈3.6 s.

## Type, colour, imagery
- **Type:** Atlas Grotesk (body, 14 px) and Sharp Grotesk variable (display).
- **Palette:** the full Dropbox brand palette is shown:
  - yellow 250,210,75
  - plum 137,32,85
  - cyan 61,211,238
  - orange 255,140,25
  - navy 40,55,80
  - lavender 200,175,240

## Works
- Reduced motion is taken seriously.
- All 12 tab stops are focus-visible (7 inside iframes).
- 0 low-contrast samples.

## Doesn't
- **JS 10.3 MB, CSS 1.4 MB and fonts 4.3 MB** for a guidelines site.
- **CLS 0.41 on desktop** and 0.121 on mobile.
- The first visual change comes at 2.7 s.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 2.83 s (needs improvement); INP 113 ms (good); CLS 0.08 (good).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/dropbox-brand.txt`, `../data/visual_notes.md`.
