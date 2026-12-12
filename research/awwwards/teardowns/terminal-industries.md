# Terminal Industries — Site of the Month, Sep 2025

- **URL:** https://terminal-industries.com/
- **Jury score:** 7.68 overall. Design 7.95, Usability 7.36, Creativity 7.65, Content 7.57.
- **Capture:** valid.
- **What it is:** B2B software for truck-yard logistics. The H1 reads "The yard of the future starts today."

## First screen
- A truck in silhouette against a dusk gradient.
- A floating pill nav with a **lime "Explore product" CTA**.
- A "scroll to explore" cue. A logistics product presented like a film poster.

## Motion (measured)
- **Eases:** `0.39,0.57,0.56,1` (sine-out) ×47 and **`0.19,1,0.22,1` (expo-out) ×35**. GSAP expo.out ×18 and expo.inOut ×15.
- **Durations:** 200 ms ×114 and 300 ms ×82, the house micro-interaction durations.
- **Scroll sampling** (7,051 px):
  - **42 fade reveals, ~446 px travel, start at 96 % of viewport height.** These are the textbook "rise and fade in" values.
  - 95 elements move with the page and 13 move slower.
- **Wheel:** one 400 px tick takes 215 ms to start, 50 % at +85 ms and 90 % at +600 ms. A heavier smoothing tail.
- **Cursor follower:** t50 **181 ms**, t90 374 ms.
- **Transition:** /about changes the URL after **106 ms** and settles at **≈2.0 s**.

## Type, colour, imagery
- **Type:** Suisse Intl. H1 is 70 px at line-height 0.95 and −3.6 px tracking. Geist Mono for 13 px uppercase labels tracked +2.34 px.
- **Palette:** white, deep teal 5,36,36, black, and **lime 171,255,2** (CTA).
- **Imagery:** 39 images (all with alt text) and 4 videos. Industrial photography and product UI.

## Works
- The CTA is visible above the fold, which is rare among Sites of the Month.
- Reveal values that can be copied, plus a 2.0 s transition.

## Doesn't
- **CLS 1.001 on desktop**, the worst layout shift in the sample: large images arrive without reserved space.
- **1,006 requests and 28.3 MB of images.** Lab LCP is 2.26 s on desktop.
- Low contrast: 20 of 60 samples. The first 4 buttons have no visible focus.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 4.58 s (poor); INP 312 ms (needs improvement); CLS 1 (poor).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/terminal-industries.txt`, `../data/visual_notes.md`.
