# GQ × Audemars Piguet: The Extraordinary Lab — Site of the Month, Mar 2026

- **URL:** https://www.gq.com/sponsored/story/the-extraordinary-lab
- **Jury score:** 7.74 overall. Design 7.85, Usability 7.24, Creativity 8.18, Content 7.96.
- **Capture:** partial. The story is click- and sound-gated with a 900 px document, so scroll metrics don't apply.
- **What it is:** a sponsored editorial story (Condé Nast for Audemars Piguet), told in WebGL with sound.

## First screen
- A black screen with faint white wireframe line drawings.
- One micro-caption: "Follow a story told by Cam Wolf…".
- A **"Click anywhere to enable sound"** gate. Nothing can be read until you opt in.

## Motion (measured)
- **Libraries:** Theatre.js (sequenced camera and scene timeline), Lenis (`lerp: .15`), three.js and GSAP.
- **Eases:**
  - `0,0.59,0.32,1` ×26 and `0.23,1,0.32,1` ×18. Both are out-curves.
  - sine.inOut ×13, a calm, filmic feel.
  - `0.45,0.05,0.55,0.95` ×11.
- **Durations:** 300 ms ×74, 1,000 ms ×39 and 1,300 ms ×6.
- **Transition:** going back to / takes **≈9.4 s** to settle. It's a film, not a page.

## Type, colour, imagery
- **Type:** EB Garamond and Adobe Garamond for nav and buttons, Helvetica Neue and GT America for captions. An editorial serif signals magazine heritage.
- **Palette:** black and white with a powder-blue 173,216,230 accent.
- **Weight:** JS **12.4 MB** (the heaviest in the sample), images 8.7 MB and media 12.8 MB.

## Works
- The sound gate turns a sponsored post into an event. Content scored 7.96.
- CLS 0; 27 reduced-motion rules in the code.

## Doesn't
- **0 of 12 tab stops show a visible focus.** Keyboard users are lost.
- 12.4 MB of JS and 1.8 s of long tasks.
- No readable text without the click; tap targets on mobile: 3 of 10 tiny.

## Field data (CrUX)
- Chrome UX Report has no data for this site: too little real Chrome traffic.

## Evidence
- `../data/summaries/gq-ap-the-extraordinary-lab.txt`, `../data/visual_notes.md`.
