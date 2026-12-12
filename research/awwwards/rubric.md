# Scoring rubric for submitted sites (v1.0 / v1.1)

A submitted site gets **two scores**, because the data shows they measure different things (see `patterns.md` §0):

1. **Award score (0–10):** how likely the Awwwards jury is to rate it highly. It predicts the jury; it is not advice to copy everything the jury likes.
2. **Works score (0–100):** whether the site is fast, accessible and usable on a phone, and whether its motion respects the visitor.

For shops, add the **shop checklist** (§3). Improvements we propose must raise *Works* without lowering *Award*.

Both automated scores come from `tools/score.py` running on a capture (`tools/capture.js` → `summarize.js` → `features.py`). The weights below are frozen. They were committed before the blind test (§5) looked at any unseen site's jury score.

## 1. Award score

### v1.0 (judgment weights, set before fitting)

| Component | Weight | Measure | Full marks at |
|---|---|---|---|
| Spectacle | 35 % | Large canvas present (50 %) + main-thread long tasks (50 %) | Canvas ≥1 large; long tasks ≥3,000 ms |
| Motion system | 25 % | Distinct custom beziers (50 %) + SPA page transitions (25 %) + cursor follower (25 %) | ≥5 beziers |
| Choreography | 20 % | Pinned + horizontal + fade-reveal elements | ≥20 |
| Display type | 20 % | Largest font size used for ≥10 characters | ≥100 px (0 at 24 px) |
| Category | – | Shop | −1.0 |

- **In-sample:** ρ = **0.46** vs jury overall (n = 25, permutation p = 0.024).

### v1.1 ("spectacle model", fitted on the 25 training sites)

The formula is:

`10 × (min(long tasks / 3000 ms, 1) + 0.5 × [large canvas]) / 1.5 − 3.33 × [shop]`

- **In-sample:** ρ = **0.78**, but it was fitted on these sites, so this is not evidence. Only the blind test counts.
- Long tasks are a proxy for "a rich real-time scene", not a virtue. A site cannot raise its Award score by blocking the main thread.

### Human review (for the report, not part of the automated test)

Score each 0–2 from the recording and the first-screen screenshot:

- **One governing idea.** Can you name it in five words? For example: Era's arch, Floema's floating catalogue, Oryzo's absurd premium coaster, Renaissance's changelog as a book.
- **House motion.** One out-curve and one in-out curve, used everywhere (see `patterns.md` §1).
- **Type with conviction.** A display size ≥100 px with tight tracking (−3 to −6 %), or a deliberate single size (Immersive Garden's 36 px serif).
- **Imagery.** Full-bleed, art-directed, never stock.
- **Signature interaction.** A moment people would screen-record and share.

## 2. Works score (0–100)

| Group | Points | Measures (full → zero) |
|---|---|---|
| Speed | 30 | LCP 2.5 s → 4 s (Lighthouse mobile if available, else capture); CLS 0.1 → 0.25; long tasks 200 → 2,000 ms; JS + images + media 5 MB → 30 MB |
| Accessibility | 30 | Share of the first 12 tab stops with visible focus; 1 − share of low-contrast text samples; 1 − share of images without alt |
| Mobile | 20 | 1 − share of text under 12 px; tiny tap targets 0 % → 20 % |
| Motion respect | 20 | Reduced motion really reduces GSAP work (1) / only CSS rules (0.5) / none (0); transition settle 1.5 s → 5 s; URL change 250 ms → 1,000 ms; cursor-follower t90 400 → 800 ms |

Scoring rules:
- A measure that could not be taken gets half credit and a flag.
- **A blocked, gated or down site scores 0** and the report says why: a bot wall, a "browser not supported" gate, 401, or 5xx.

**CWV verdict (lab).** "Pass" if LCP ≤ 2.5 s, CLS ≤ 0.1 and long tasks ≤ 600 ms. This must be checked against CrUX field data where it exists (§5).

## 3. Shop checklist (pass / fail, each with evidence)

1. A product, its price and a path to buy are visible in the first screen on a 390 px phone. Outfit, Odd Ritual and Permian pass; Dime fails (its modal covers the hero).
2. No modal, cookie dialog or region picker covers the hero on the first visit. Dime, Serotoninn and Permian fail.
3. The URL changes in ≤250 ms when going to the list, the product page and the cart. Outfit fails (1,324 ms to /bag), as does Permian (1,512 ms to /shop).
4. Price, add-to-cart and the size selector are never animated in on scroll.
5. Autoplay video has a poster, is lazy-loaded and does not autoplay on cellular or with Save-Data. Pedestal fails (368 MB).
6. A WebGL hero has a static fallback, and the shop works without WebGL. Santioni fails.
7. Every tab stop in the header, product card and cart shows visible focus. Odd Ritual fails (0 of 12).
8. Text contrast is ≥4.5:1 on price and CTA text. Odd Ritual fails (52 of 60 samples low), as do Outfit (31 of 33) and Pedestal (38 of 60).

## 4. Report format for a submitted site

1. First screen: our screenshot plus one line on the governing idea, or its absence.
2. Award score (v1.1 and the v1.0 components), with the human review notes.
3. Works score with each measure, each flag, and the CWV verdict (lab, plus field data where available).
4. Shop checklist, if it is a shop.
5. The three changes with the largest gain, each with a value taken from `patterns.md`. For example: "change the reveal start from 76 % to 92 % of viewport height", or "move the URL change before the wipe so it happens under 250 ms".

## 5. Pre-registered checks

- **Blind ranking:**
  1. Capture 10 award-listed sites that are not in the training sample.
  2. Score them with v1.0 and v1.1 as committed.
  3. Only then fetch their jury scores.
  - **Pass:** Spearman ρ ≥ 0.6 vs the jury overall.
  - Both versions are reported, pass or fail.
- **Works vs field data:** each lab CWV verdict is compared with CrUX (75th percentile, phone) where CrUX has the origin.
  - **Pass:** the verdicts agree on ≥80 % of the sites that have field data.
