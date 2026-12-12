# Checks: results, including failures

Pass criteria were set before running (see `rubric.md` §5). Rubric v1.0/v1.1 was committed in `825ff98` before any check ran.

## 1. Lab "works" verdict vs real-user field data (CrUX) — run

- **Source:** Chrome UX Report, phone, p75, 28 days (2026-11-12 to 2026-12-09), fetched through Firecrawl's CrUX provider. The data is in `data/crux_phone.tsv`. *Chrome UX Report data by Google, licensed under CC BY 4.0.*
- **Coverage:** 21 of 26 reachable sites.
  - No CrUX data: Floema, the GQ story, Odd Ritual and Permian.
  - Partial data only: Tracing Art (CLS only), Outfit (no INP).
  - Siena has all-devices data only.

| Result | Value |
|---|---|
| Sites with both a lab and a field verdict | 17 |
| Agreement | **14 / 17 = 82 %** → meets the ≥80 % criterion |
| Baseline "always say fail" | 15 / 17 = 88 % |
| Lab LCP vs field LCP (Spearman) | **+0.04** (n = 18) |
| Unthrottled mobile capture LCP vs field LCP | +0.40 |
| Desktop lab CLS vs field CLS | +0.72 (n = 12) |
| Lab long tasks vs field INP | +0.49 |
| Works score vs field LCP | +0.02 (n = 20) |

**Verdict:** a formal pass, but **it does not beat the trivial baseline.** The lab LCP from a single sandbox load does not track real users' LCP.

The three disagreements:
- **Era:** lab pass, field fail. Field CLS is 0.56: the layout shifts happen during scrolling and Barba navigation, after the lab measurement window. Field INP is 340 ms.
- **Son Daven:** lab pass, field fail. Field INP is 370 ms on phones; the lab has no interaction measure.
- **Dime:** lab fail, field pass. Lighthouse's throttled mobile LCP of 10.2 s is far worse than the field value of 1.36 s, because Shopify's CDN and real caching beat a cold, throttled load.

**What changes in the product:**
- Use CrUX first whenever the origin has data, and treat lab numbers only as diagnostics.
- Add a measured INP proxy: time to next paint after a real click and a real key press.
- Measure CLS across scrolling and a navigation, not only at load.

**The finding that matters for selling:** **15 of 17 award-winning sites with field data fail Core Web Vitals on phones.** Only Mindmarket and Dime pass.
- 13 of 17 have INP above 200 ms.
- 8 of 17 have LCP above 4 s: Lama Lama 6.7 s, Oryzo 7.5 s, Renaissance 6.5 s, Ponpon 5.5 s, Terminal 4.6 s, Siena 5.1 s, Immersive Garden 10.4 s, David Whyte 9.5 s.
- Outside the 17, Serotoninn also fails, with an LCP of 7.4 s.

## 2. Blind ranking of 10 unseen sites vs jury — NOT RUN (blocked)

- The scripts are ready and committed:
  - `tools/listing.js` picks 10 unseen award-listed slugs.
  - `meta.js` writes their jury scores to a file that is not read until scoring is done.
  - `tools/blind.sh` captures them.
  - `tools/score.py` + `tools/spearman.py` score them.
- **Blocked because:**
  - The Vercel Sandbox Hobby allowance is used up until 2027-01-01 (HTTP 402 on create).
  - This container's network blocks awwwards.com and the award sites.
- **In-sample only (not evidence):** v1.0 ρ = 0.46 (p = 0.024); v1.1 ρ = 0.78 (fitted on the same sites).

## 3. Rebuild 3 signature motions, diff vs live — NOT RUN on the live sites (blocked, same reason)

`tools/rebuild.js` rebuilds three motions from the values in `patterns.md` only:
- **Outfit intro:** 2 s `cubic-bezier(0.19,1,0.22,1)`, 500 ms delay.
- **Renaissance hover pop:** 0.5 s `cubic-bezier(0.34,1.56,0.64,1)`.
- **Odd Ritual cursor follower:** 0.5 s power3.out.

For each, it records the live element on every animation frame and compares timing (the frame where each trajectory crosses 10/50/90 %) and SSIM on frames rendered from both trajectories.

**Validated locally against synthetic pages that use the same motions:**

| Case | Δ frames at 10/50/90 % | Timing | SSIM mean / worst frame |
|---|---|---|---|
| Hover pop | 0.07 / 0.13 / 0.16 | pass | 0.999 / 0.976 |
| Intro (2 s expo-out, 500 ms delay) | 0.12 / 0.06 / 0.05 | pass | 1.000 / 0.969 |
| Cursor follower (0.5 s power3.out) | 0.20 / 0.23 / 0.22 | pass | 0.985 / 0.931 |
| **Negative control:** hover rebuilt with `ease` instead of the back-out curve | 3.5 / 5.6 / 10.6 | **fail** | **0.934** / 0.696 |

What the local run shows:
- The harness works and catches a wrong curve on timing.
- It also showed that **mean SSIM ≥ 0.9 is too weak a criterion:** the wrong curve still scored 0.934. The worst-frame SSIM (0.696) does catch it. When the check runs on the live sites, it should require worst-frame SSIM ≥ 0.9 as well as timing within ±1 frame.

The local run also caught a bug in the harness: a CSS transition's `startTime` is null on its first frame. The fix is in commit `6677758`.

The cursor follower's value is supported by consistency with the original measurement:
- A 0.5 s power3.out tween predicts t50 = 103 ms and t90 = 268 ms.
- The live capture measured 123 ms and 273 ms, including 1–2 frames of input latency.
