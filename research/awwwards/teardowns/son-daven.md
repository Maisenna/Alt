# Son Daven — Site of the Month, Jun 2026

- **URL:** https://sondaven.com/en
- **Jury score:** 7.62 overall. Design 7.70, Usability **7.16**, Creativity 8.15, Content 7.59.
- **Capture:** valid. No internal link was found for the transition test.
- **What it is:** a Mallorca investment and real-estate project with a cinematic, editorial treatment.

## First screen
- At ~7 s the screen still shows the loader: a dark umber field and a huge **pixel-glitched "SON DAVEN" wordmark** in tan.
- Tiny caps underneath read "SEE YOU IN THE DREAMS".
- The loader is a brand moment, but it takes a long time.

## Motion (measured)
- **GSAP 3.13.0:** 101 tweens and **205 ScrollTriggers**, the most in the sample.
  - Scrubbed `yPercent` parallax ×19.
  - `scaleY` 0.8 s ×14 (line and curtain wipes).
  - `rotation`+`xPercent`+`yPercent` ×8.
  - 5 s marquees ×7.
  - `blackPoint`/`whitePoint` tweens ×5 (an image-filter shader effect).
- **Scroll sampling:**
  - **11 pinned** sections and 10 horizontal.
  - 11 elements move slower than the page.
  - 14 canvases cover more than 30 % of the viewport.
- **Smooth scroll:** Lenis `duration: 1.2`. Barba is present.
- **Eases in the bundle:**
  - `0.65,0,0.45,1` ×12 and `0.2,0.7,0.2,1` ×12.
  - Back-out `0.34,1.56,0.64,1` ×6.
  - Links use `0.6s cubic-bezier(0.25,1,0.5,1)` ×28.
- **Reduced motion:** GSAP tweens drop **101 → 36**, and there are 19 reduced-motion rules in the code. This is the best reduced-motion handling in the sample.

## Type, colour, imagery
- **Type:**
  - KTF Metro Blueline for running text, at 10 px uppercase (6,850 chars).
  - KTF Metro Roman for display: 56 px with **−3.58 px tracking** in H2, and up to 144 px.
- **Palette:** umber 44,40,36 and sand 168,148,116. Monochrome plus one warm tone.
- **Imagery:** sun-washed architecture and landscape photography. **Images weigh 27.6 MB.**

## Works
- The reduced-motion implementation is exemplary.
- The design language is consistent: one typeface family and two colours.
- CLS stays low (0.025) despite heavy pinning.

## Doesn't
- **Mobile legibility fails:**
  - 146 of 174 text samples are under 12 px.
  - 20 of 66 tap targets are tiny.
  - This matches the lowest usability sub-score of the high-design sites (7.16).
- Keyboard: 4 of 12 tab stops have no visible focus.
- 27.6 MB of images and 300 requests.
- The long branded loader delays all content.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 1.72 s (good); INP 370 ms (needs improvement); CLS 0 (good).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/son-daven.txt`.
