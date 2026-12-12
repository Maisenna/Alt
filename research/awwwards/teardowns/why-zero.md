# Why Zero (Zero University) — Site of the Month, Sep 2026

- **URL:** https://why.zero.university/
- **Jury score:** 7.73 overall. Design 7.70, Usability 7.46, Creativity 8.16, Content 7.75.
- **Capture:** valid, but this is a single-viewport WebGL experience (document height 900 px, no native scroll).
- **What it is:** a recruiting and story site for "Zero — Human Infrastructure to Get Hired".

## First screen
- A full-bleed WebGL 3D scene: aerial, teal ice/water texture and a green 3D landmass.
- One tiny label and a comet-like light streak.
- Almost no UI chrome; content waits for interaction.

## Motion (measured)
- **Load:** the load event fires at 0.5 s; motion runs to the end of the 5.2 s window.
- **Long tasks total 2.4 s** (WebGL scene build, software GL).
- **Eases:** GSAP power2 family — power2.out ×30, power2.inOut ×11, power2.in ×10 — plus back.out ×5.
- **CSS:** 600 ms ×11.
- **Cursor:** the native cursor is hidden (`cursor:none`). The custom follower has t50 = t90 = **541 ms**, end error 40 px.
  - This is the slowest follower measured: deliberately floaty, but it feels laggy for pointing.
- Ambient WAAPI loops: 700 ms transform ×5 and a 9 s background-position drift.

## Type, colour, imagery
- **Type:** PP Supply Mono (64 chars) and Supply Sans. Buttons are 10 px uppercase, tracked +1.2 px. A 150 px display numeral.
- **Palette:** deep teal 28,72,57 with translucent whites.
- **Imagery:** all generated in WebGL; one image.

## Works
- Fast first paint: LCP 507 ms on desktop and 157 ms on mobile.
- Light (1.4 MB JS, 8 KB images).
- Buttons are focus-visible (10 of 12).

## Doesn't
- **No content without WebGL and interaction**, so crawlers and link previews see almost nothing.
- A 541 ms cursor lag under a hidden native cursor.
- Mobile: 5 of 7 text samples are under 12 px.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 1.89 s (good); INP 331 ms (needs improvement); CLS 0 (good).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/why-zero.txt`.
