# Bruno Simon's portfolio — Site of the Month, Jan 2026

- **URL:** https://bruno-simon.com/
- **Jury score:** 8.11 overall. Design 8.05, Usability 7.83, Creativity **8.62**, Content 8.18.
- **Capture:** data-limited. The whole site is one WebGL world (a drivable car), so there is no DOM text to measure. The screenshot browser showed pure black at 7 s.
- **What it is:** a developer portfolio as a driving game. The jury's second-highest creativity score.

## Motion (measured)
- **Intro:** motion continues to **12.6 s**. Long tasks total **4.9 s** (software GL, so the real-GPU figure will be much lower).
- **Eases:**
  - power2.inOut ×16, power2.in ×16, power2.out ×11.
  - back.out ×11, elastic.out ×7, back.in ×7.
  - Custom curves `0.4,1.6,0.65,1` and `0.49,2.2,0.53,0.75`.
  - These are toy-like, physical overshoots for a toy world.
- **Sound:** Howler.
- **Weight:** 4.2 MB JS; images are effectively 0 (everything is texture or model data).

## Works
- A game as a portfolio is unforgettable, and the jury rewarded it in every category (Usability 7.83).
- The interaction model (WASD / arrows / touch) is familiar from games.

## Doesn't
- **41 of 44 images have no alt text.** No DOM text, and all 12 tab stops are buttons with no visible focus.
- Low-GPU devices, crawlers and link previews see a black page.
- 4.9 s of main-thread blocking in the lab.

## Evidence
- `../data/summaries/brunos-portfolio.txt`, `../data/visual_notes.md`.
