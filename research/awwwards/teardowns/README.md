# Teardowns

One file per site. Every number comes from `../data/summaries/<slug>.txt` (sandbox capture: Playwright Chromium, 1440x900, software GL) or from Lighthouse 12 mobile lab where noted. Jury scores come from `../data/awwwards_meta.tsv` (Awwwards weights: Design 40 %, Usability 30 %, Creativity 20 %, Content 10 %). Visual descriptions come from `../data/visual_notes.md` (Firecrawl first-viewport screenshots, ~7 s after load).

How to read the numbers:
- **LCP / CLS / long tasks** are desktop lab values from one run in a sandbox with software WebGL. WebGL-heavy sites look slower here than on a real GPU. They are not field data (CrUX was not available; see the main README).
- **Eases** are counted from the shipped JS/CSS bundle by regex. A count is how often the curve appears in code, not how often it plays.
- **GSAP tweens / ScrollTriggers** come from live introspection of `gsap.globalTimeline` when GSAP was exposed as a global.
- **Scroll** = 60 steps of 120 px; "parallax" buckets elements by speed relative to scroll; "fadeReveals" = elements whose opacity went 0→1 while entering.
- **Cursor t50/t90** = time for a cursor-follower element to cover 50 %/90 % of a 783 px mouse jump.
- **Page transition** = time from click to URL change (urlΔ), then to the end of motion (settle).
- **Keyboard** = first 12 Tab presses; `+` = a visible focus indicator, `-` = none.
- The wheel test ("no movement from wheel") is unreliable and is not used as evidence.
- Library names come from a bundle regex that over-reports (e.g. "shopify", "react" show up everywhere). Only the `globals` list is reliable.

| Site | Overall | Capture |
|---|---|---|
| [grids-1](grids-1.md) | 7.63 | blocked (bot wall) |
| [santioni-spirits](santioni-spirits.md) | 8.09 | gated (WebGL check) |
| [why-zero](why-zero.md) | 7.73 | valid (single-viewport WebGL) |
| [era-residence](era-residence.md) | 7.61 | valid |
| [lama-lama-2](lama-lama-2.md) | 7.51 | valid |
| [son-daven](son-daven.md) | 7.62 | valid |
| [floema](floema.md) | 7.65 | valid |
| [oryzo-ai](oryzo-ai.md) | 7.86 | valid |
| [gq-ap-the-extraordinary-lab](gq-ap-the-extraordinary-lab.md) | 7.74 | partial (click/sound gate) |
| [the-renaissance-edition](the-renaissance-edition.md) | 7.92 | valid |
| [brunos-portfolio](brunos-portfolio.md) | 8.11 | limited (WebGL only) |
| [mindmarket](mindmarket.md) | 7.85 | valid |
| [lando-norris](lando-norris.md) | 8.18 | valid |
| [ponpon-mania](ponpon-mania.md) | 7.64 | valid |
| [terminal-industries](terminal-industries.md) | 7.68 | valid |
| [cartier-watches-wonders-2025](cartier-watches-wonders-2025.md) | 7.64 | failed (401) |
| [tracing-art](tracing-art.md) | 7.68 | valid |
| [montfort](montfort.md) | 7.62 | valid |
| [anime-js](anime-js.md) | 7.62 | valid |
| [navigate](navigate.md) | 7.93 | failed (site down, 525) |
| [siena-film-foundation](siena-film-foundation.md) | 7.9 | valid |
| [dropbox-brand](dropbox-brand.md) | 7.67 | valid |
| [immersive-garden-website](immersive-garden-website.md) | 8 | limited (WebGL, no scroll) |
| [david-whyte-experience](david-whyte-experience.md) | 7.63 | valid |
| [outfit](outfit.md) | 7.37 | valid |
| [pedestal](pedestal.md) | 7.23 | valid |
| [dime-mtl](dime-mtl.md) | 7.19 | valid |
| [serotoninn](serotoninn.md) | 7.37 | partial (desktop bot wall) |
| [odd-ritual](odd-ritual.md) | 7.55 | valid |
| [permian](permian.md) | 7.5 | valid |
