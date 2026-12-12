# Odd Ritual — e-commerce, SOTD Apr 2026

- **URL:** https://oddritualgolf.com/
- **Jury score:** 7.55 overall. Design 7.79, Usability 7.27, Creativity 7.39, Content 7.70. The highest-rated shop in the sample.
- **Capture:** valid, including Lighthouse.
- **What it is:** a golf apparel brand ("A modern expression of heritage") on Shopify with a Webflow front end.

## First screen
- A warm-grey studio photo of two people, one reading an "odd ritual" newspaper.
- A bold "SHOP NOW / EXPLORE OUR FIRST COLLECTION" bottom left.
- A slide counter "01".
- SHOP NOW / CART top right. Editorial photography does the selling.

## Motion (measured)
- **GSAP 3.12.7:** 13 tweens and 13 ScrollTriggers. Few, and deliberate.
  - `yPercent` 1.0 s power1.in ×4 and `y` 0.4 s power3 ×3.
  - Pinned scroller `top top → +500px`.
- **House ease:** `cubic-bezier(0.32,0.72,0,1)` ×47.
  - Two custom SVG-path eases: `M0,0 C0.15,0 0.15,1 1,1` (a steep in-out) and a multi-segment fast-out curve.
- **Scroll:** **145 horizontally moving elements**. Product rows and the lookbook slide sideways as you scroll down.
- **Cursor follower:** t50 **123 ms**, t90 273 ms. The fastest follower measured.
- **Transition:** Barba. /collections/all changes the URL after **128 ms** and settles at **≈2.8 s**.
- **Links:** `opacity 0.125s ease-out` ×80. Instant hover.

## Type, colour, imagery
- **Type:** PP Neue Montreal variable for 14 px uppercase UI (5,652 chars at 14 px). Instrument Serif for 32 px accents.
- **Palette:** off-white 244,244,244, black, grey 129,129,129 and **electric blue 5,15,255**.
- **Imagery:** editorial lifestyle photography; 161 images, all with alt text. **23.4 MB of images.**

## Lighthouse (mobile lab)
- **Perf 46**, a11y 89, best practices 96, SEO 100.
- FCP 2,072 ms, **LCP 81,161 ms** (lab outlier: the LCP image loaded at the very end of the trace), TBT 704 ms, CLS 0. 24.1 MB.

## Works
- The fastest cursor and hover response in the sample: motion feels responsive, not floaty.
- Few, purposeful GSAP tweens.

## Doesn't
- **0 of 12 tab stops show a visible focus.**
- **52 of 60 text samples are low-contrast.**
- 24 MB of images on the home page.

## Field data (CrUX)
- Chrome UX Report has no data for this site: too little real Chrome traffic.

## Evidence
- `../data/summaries/odd-ritual.txt`, `../data/visual_notes.md`.
