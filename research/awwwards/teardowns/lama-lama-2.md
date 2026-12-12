# Lama Lama — Site of the Month, Jul 2026

- **URL:** https://lamalama.com/
- **Jury score:** 7.51 overall. Design 7.64, Usability 7.36, Creativity 7.52, Content 7.39.
- **Capture:** valid.
- **What it is:** a creative agency site. The H1 reads "A creative digital agency that goes all in or not at all."

## First screen
- A cinematic, back-lit portrait with rim light and lens rays, full-bleed.
- A heavy uppercase grotesk headline sits bottom-left.
- Mono micro-labels and a live clock "[ 00:17:13 ]".
- Floating pill nav.
- A "Get in touch" card with a portrait thumbnail is pinned top-right.

## Motion (measured)
- **Eases:** GSAP named eases dominate: **power4.out ×129, expo.out ×78**, power4.inOut ×8.
  - This is a "strong-out" studio: fast start, long soft landing.
- **Scroll sampling** (5,069 px):
  - 153 elements move with the page and 7 are pinned.
  - **10 fade reveals, ~233 px travel, start at 97 % of viewport height.** Elements reveal just as they enter.
- **Cursor follower:** t50 = t90 = **228 ms**, end error 14 px. It is tight and responsive.
- **Page transition:** Swup. Clicking /contact/ changes the URL after **219 ms** and settles at **≈0.9 s**, the fastest settle among the sites with transitions.
- 24 video elements (work reels) and 2 large canvases.

## Type, colour, imagery
- **Type:** Suisse BP Intl (3,206 chars) at 20 px with −0.4 px tracking, plus Sometype mono for nav and buttons.
- **Size scale:** 16 / 20 / 32 / 40 / 48 / 72 / 80.
- **Palette:** cream 249,244,235 and near-black 26,28,28. Strict two-tone.
- **Imagery:** case-study video and photography; 131 images, all with alt text.

## Works
- Every one of the 12 tab stops is focus-visible.
- LCP 191 ms on desktop and 137 ms on mobile. CLS 0.
- A **0.9 s page transition** shows that stylish transitions don't need to be slow.
- Light weight for an agency: JS 849 KB, images 1.7 MB.

## Doesn't
- Mobile: 37 of 67 text samples are under 12 px and 8 of 60 tap targets are tiny.
- 647 ms of long tasks on desktop.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 6.73 s (poor); INP 219 ms (needs improvement); CLS 0 (good).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/lama-lama-2.txt`.
