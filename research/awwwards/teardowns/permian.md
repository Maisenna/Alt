# Permian — e-commerce, SOTD Nov 2025

- **URL:** https://www.permianworld.com/
- **Jury score:** 7.50 overall. Design 7.71, Usability 7.14, Creativity 7.59, Content 7.57.
- **Capture:** valid, including Lighthouse. Next.js with a custom scroller.
- **What it is:** an outdoor footwear brand selling "drops".

## First screen
- A black shoe sole in extreme close-up with electric-blue laces, cropped huge.
- A blue pill nav: HOME / SHOP THE DROP / OUR STORY / CHAT TO US.
- Mono labels.
- A "[ HORIZON HIKE ] SHOP THE DROP" CTA centred at the bottom.
- A live "someone in … bought this" social-proof toast.
- A blue cookie bar.
- Blue frame lines around the viewport are part of the design (a "technical drawing" motif).

## Motion (measured)
- **House ease:** **`cubic-bezier(0.23,1,0.32,1)` (quint-out) ×26.**
  - Live on links: `color 0.5s` + `opacity 0.5s` ×21 and hover 500 ms ×12.
- **Intro:** opacity 1,200 ms ×4 and a transform 600 ms `0.25,0.46,0.45,0.94`.
- **Scroll:** motion energy 3.08 (high) in a short page. 1 pinned element and 1 horizontal.
- **Transition:** /shop changes the URL after **1,512 ms** and settles at ≈4.5 s.

## Type, colour, imagery
- **Type:** Supply Mono at 12 px uppercase (595 chars) and Ballinger at 64 px for the few headlines.
- **Palette:** white, grey 221,221,221, black, **Klein blue 31,53,249** and ice 242,244,255.
- **Imagery:** macro product photography and 3 videos (6.0 MB).

## Lighthouse (mobile lab)
- **Perf 69**, a11y 88, best practices 100, SEO 92.
- FCP 1,681 ms, LCP 6,445 ms, TBT 325 ms, CLS 0. **709 KB**, the lightest shop.

## Works
- The CTA and social proof are in the first screen.
- Light bundle (573 KB JS).
- 0 mobile text samples under 12 px. 0 low-contrast samples.

## Doesn't
- **1.5 s before the URL changes when going to /shop**, which slows the path to purchase.
- 4 of 12 tab stops have no visible focus. 7 of 32 mobile tap targets are tiny.

## Field data (CrUX)
- Chrome UX Report has no data for this site: too little real Chrome traffic.

## Evidence
- `../data/summaries/permian.txt`, `../data/visual_notes.md`.
