# Immersive Garden — Site of the Month, Jan 2025

- **URL:** https://immersive-g.com/
- **Jury score:** 8.00 overall. Design 8.09, Usability 7.51, Creativity 8.40, Content **8.34**.
- **Capture:** data-limited. It is a WebGL site with no native scroll (document height 900 px, travel 0), and the WebGL scene had not loaded in the screenshot.
- **What it is:** the portfolio of a Paris digital-experience studio.

## First screen
- A near-empty grey screen.
- A tiny logo and "Innovative digital experiences studio". The WebGL scene is still loading.

## Motion (measured)
- **Eases:** **sine.inOut ×115**, the gentlest easing profile in the sample. Bezier `0.45,0.05,0.55,0.95` (sine in-out) ×28.
- **Durations:** 500 ms ×93.
- **Links:** `opacity 0.3s cubic-bezier(0.165,0.84,0.44,1)` (quart-out).
- **Transition:** /projects/ changes the URL after **105 ms**.

## Type, colour, imagery
- **Type:** PS Times (serif) at 36 px for everything (2,178 chars at one size). One serif at one size.
- **Palette:** fog grey 232,232,232 and near-black 3,3,3.
- **Imagery:** WebGL renders of client projects; 39 images, **all 39 without alt text**.

## Works
- High Content (8.34) and Creativity (8.40): the work speaks.
- A restrained type system.

## Doesn't
- **LCP 6.2 s on desktop** and 1.9 s on mobile.
- **Images 39 of 39 without alt text.**
- No tab stop shows a visible focus.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 10.43 s (poor); INP 213 ms (needs improvement); CLS 0 (good).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/immersive-garden-website.txt`, `../data/visual_notes.md`.
