# Awwwards teardown study

**Question:** what makes award-winning sites work, and what doesn't? The answer should support a product that takes a customer's site or shop and makes it much better.

**Sample:**
- 24 Sites of the Month (Dec 2024 to Nov 2026).
- 6 award-winning e-commerce sites.

Each site was recorded and measured in a real browser. Jury scores come from Awwwards; real-user field data comes from the Chrome UX Report.

## Read in this order

1. **`patterns.md`**: the motion pattern library, by category:
   - easing vocabulary
   - loader and intro
   - entrance and reveal
   - scroll-linked motion
   - cursor and hover
   - page transitions
   - WebGL
   - reduced motion
   - imagery

   Each pattern has measured values, the sites it was seen on, and whether it helps or hurts, especially on shops.
2. **`teardowns/`**: one file per site. Covers:
   - first screen
   - measured motion
   - type, colour and imagery
   - stack
   - what works and what doesn't
   - real-user field data
   - capture caveats
3. **`rubric.md`**: how a submitted site is scored. There are two scores:
   - **Award** (predicts the jury)
   - **Works** (speed, accessibility, mobile, motion respect)

   Plus a shop checklist and the report format.
4. **`checks.md`**: the external checks and their real results, including what failed and what could not run.

## Headline findings

1. **The jury rewards spectacle, not function.**
   - Jury score rises with main-thread long tasks (ρ +0.62) and WebGL canvases (ρ +0.55).
   - It is unrelated to LCP (−0.08), JS weight (+0.10) or visible keyboard focus (−0.21).
2. **The winners mostly don't work well for real users.**
   - 15 of 17 winners with field data fail Core Web Vitals on phones.
   - On 6 of 25 sites (Bruno, GQ, Immersive Garden, Tracing Art, David Whyte, Odd Ritual), no tab stop showed visible focus.
   - The worst images-without-alt rates: Immersive Garden 39/39, Bruno 41/44, Oryzo 17/18.
3. **That gap is the product.** Keep the craft the jury and the customer love: one governing idea, one house ease, confident type, art-directed imagery. Fix what fails: field LCP and INP, focus, contrast, alt text, slow transitions, and modals over the hero.
4. **Copyable values:**
   - House ease: expo-out `cubic-bezier(0.19,1,0.22,1)`.
   - Reveals start at ~92 % of viewport height and travel ~250 px.
   - Cursor followers need t90 ≤ 400 ms.
   - The URL should change in under 250 ms, and the page should be readable in under 1 s after a click. Lama Lama settles in 0.9 s; the median is 3.6 s.
5. **Shops score lower with the jury** (mean 7.37 vs 7.77). The best shops sell in the first screen and use motion on product imagery.

## How it was measured

- **Capture:** `tools/capture.js` in Playwright Chromium on Vercel Sandbox, at 1440×900 plus an iPhone 13 profile. It records:
  - video and a motion-energy curve (ffmpeg)
  - performance observers
  - GSAP and WAAPI introspection
  - easing from the bundle
  - scroll sampling
  - hover, cursor-follower and page-transition timing
  - a 12-tab keyboard pass
  - a reduced-motion run
  - contrast, alt text and mobile legibility
- **Summaries and analysis:**
  - `tools/summarize.js` writes `data/summaries/*.txt`.
  - `tools/features.py` turns them into `data/features.tsv`.
  - `tools/score.py` scores sites and `tools/spearman.py` computes correlations.
- **Extra sources:**
  - Lighthouse 12 mobile lab for the shops.
  - First-screen screenshots via Firecrawl (`data/visual_notes.md`).
  - CrUX via Firecrawl's CrUX provider (`data/crux_phone.tsv`).

## Limitations (read before trusting a number)

- **Blocked or unreachable** (5 of 30, reported rather than scored):
  - Grids: bot wall.
  - Santioni: "browser not supported" WebGL gate.
  - Cartier: the listed staging URL returns 401.
  - Navigate: site down, HTTP 525.
  - Serotoninn desktop: bot wall. Its mobile and Lighthouse passes worked.
- **Data-limited:** Bruno, Immersive Garden and GQ are canvas-only or click-gated, so there is little DOM to measure.
- **Lab conditions:**
  - The sandbox has software WebGL, so WebGL sites look slower than on a GPU.
  - Each site was loaded once.
  - Lab LCP does not track real users' LCP (ρ 0.04 vs CrUX). Use field data where it exists.
- **Measurement reliability:**
  - Library detection by bundle regex over-reports. Only the `globals` field is reliable.
  - The wheel test is unreliable and is not used as evidence.
- **Infrastructure limits:**
  - The Vercel Hobby plan allows 45-minute sandboxes and its yearly allowance is now used up, until 2027-01-01.
  - Output had to come back through ~2 KB log reads.
  - The raw videos lived in the sandboxes and are gone. The summaries hold everything that was measured from them.
- **Bug found and fixed:** the batch runner's stdin was being consumed by ffmpeg and node, which truncated slugs and started some captures with empty URLs. Fixed in `tools/batch.sh`; the affected sites were re-run.
- **Not yet run:** the blind 10-site ranking test and the live motion-rebuild test. See `checks.md` for why, and for what is ready.
