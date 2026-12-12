# David Whyte Experience — Site of the Month, Dec 2024

- **URL:** https://davidwhyte.com/experience/
- **Jury score:** 7.63 overall. Design 7.69, Usability 7.39, Creativity 8.01, Content 7.40.
- **Capture:** valid.
- **What it is:** a poetic, scroll-told experience for the poet David Whyte.

## First screen
- A watercolour tree forming out of ink.
- Poem lines: "You start with a painter's hand…".
- "Scroll to explore". Slow and literary; motion sets the reading pace.

## Motion (measured)
- **House ease:** **`0.19,1,0.22,1` (expo-out) ×83**, the most uses of any bezier in the sample.
  - Also `0.46,0.03,0.52,0.95` ×24 and `0.25,0.46,0.45,0.94` ×23.
  - GSAP power2.out ×45 and power3.out ×33.
- **Durations:** 800 ms ×63 and 1,000 ms ×58. Long, calm movement.
- **Smooth scroll:** Lenis `duration: 1.2`.
- **Wheel:** one 400 px tick → 410 px; 50 % at +340 ms and 90 % at +622 ms.
- **Scroll:** **9 fade reveals, ~241 px, start at 91 % of viewport height**. 61 elements move with the page and 3 move faster.
- **Cursor follower:** t50 = t90 = **386 ms**, end error 0.
- **Transition:** / changes the URL after 1,016 ms and settles at ≈3.5 s.

## Type, colour, imagery
- **Type:**
  - Canela Text at **weight 100**, 52 px (H2): an ultralight serif for poetry.
  - Roobert sans for 14–18 px body.
- **Palette:**
  - paper 231,231,226 and 239,234,226
  - **rust 172,79,39**
  - ochre 216,145,76
- **Imagery:** watercolour and ink, rendered in WebGL with video.

## Works
- Motion pace matches the content (poetry): long eases and slow reveals.
- 0 low-contrast samples and 0 of 70 mobile text samples under 12 px.

## Doesn't
- **0 of 12 tab stops show a visible focus.**
- JS 6.9 MB and 1.07 s of long tasks. LCP 1.8 s.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 9.45 s (poor); INP 204 ms (needs improvement); CLS 0.23 (needs improvement).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/david-whyte-experience.txt`, `../data/visual_notes.md`.
