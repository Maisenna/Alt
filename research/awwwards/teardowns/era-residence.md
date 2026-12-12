# ERA Residence — Site of the Month, Aug 2026

- **URL:** https://www.era-residence.com/
- **Jury score:** 7.61 overall. Design 7.81, Usability 7.30, Creativity 7.73, Content 7.53.
- **Capture:** full and valid (desktop, mobile, reduced motion, keyboard).
- **What it is:** a marketing site for luxury residences in Estepona, Spain. It sells apartments off-plan.

## First screen
- A deep burgundy field (rgb 52,12,36) with a centred logo.
- An **arch-shaped mask** frames bright villa and pool photography.
- Letter-spaced caps "C O S T A   D E L   S O L" sit on either side of the arch.
- It uses luxury real-estate codes: symmetry, one hero image and a large field of colour.

## Motion (measured)
- **Intro:** first visual change at 0.6 s; motion runs past the 5.2 s measurement window.
- **GSAP 3.15.1:** 86 live tweens and **178 ScrollTriggers**. Scrub values are 0.5, true and 0.25.
  - Tween mix:
    - `yPercent`+`translateZ` parallax ×9 and `yPercent` ×8, all scrubbed, 0.5 s linear.
    - SVG `strokeDasharray` line draws, 0.8 s, InOut ×6.
    - `clipPath` reveals ×3.
    - Progress tweens on `expo` ×11.
- **Scroll sampling** (4,540 px travelled, native scroll with Lenis):
  - 16 elements move slower than the page (<0.5×); 12 move with it.
  - 6 pinned sections.
  - **8 horizontal** sections.
  - 2 scale animations and 1 clip animation.
- **Smooth scroll:** Lenis, `duration: 1.2`.
- **Page transitions:** Barba.
  - Clicking /apartments changes the URL after **144 ms**, and motion settles by **≈2.8 s**.
- **Link and hover easing:**
  - `0.8s cubic-bezier(0.25,1,0.5,1)` (a quart-out) ×7.
  - `0.8s cubic-bezier(0.76,0,0.24,1)` (an in-out) ×4.
  - Marquees run at 32 s linear.
- **Reduced motion:** the live GSAP tween count drops **86 → 36** under `prefers-reduced-motion`. This is one of only two sites in the sample that actually reduce GSAP work.

## Type, colour, imagery
- **Type:**
  - Maison Neue Extended does almost everything (2,648 chars). Body copy is 9.9 px, bold, uppercase, tracked +0.48 px.
  - Ambroise François serif for display.
  - A script face (Sloop Script) is used for 19 chars only.
- **Size scale:** 12 / 10 / 36 / 57 / 86 / 122 / **173 px**. Huge display sizes sit next to tiny caps, with almost nothing in the middle.
- **Palette:**
  - burgundy 52,12,36
  - bone 243,243,236
  - pale sky 181,206,219
  - navy 23,35,59
- **Imagery:** architectural renders and lifestyle photography. 8 videos. **Images weigh 24.1 MB and media 38.4 MB.**

## Stack
- GSAP + ScrollTrigger + SplitText, Lenis, Barba, Lottie and Howler, on Webflow (from globals).

## Works
- Every one of the 12 tab stops shows a visible focus indicator.
- Fast first paint in the lab: LCP 511 ms on desktop and 191 ms on mobile, and CLS 0.018 at load. **Real phones disagree**: field CLS is 0.56 (poor), because shifts happen while scrolling and navigating. See the field data below.
- Reduced-motion users really do get less motion.
- One strong idea (the arch) carries the brand. The horizontal sections and pinned chapters pace a long story (document height 21,670 px).

## Doesn't
- **62 MB of images and video** on the home page. On mobile data this is the main risk, and it is invisible in lab LCP.
- 9.9 px uppercase bold body text. On mobile, 29 of 49 text samples are under 12 px.
- A 2.8 s page transition is long for a site whose job is to get people to a floor plan.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 2.75 s (needs improvement); INP 340 ms (needs improvement); CLS 0.56 (poor).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/era-residence.txt`, `../data/visual_notes.md`.
