# Santioni Spirits — Site of the Month, Oct 2026

- **URL:** https://santionispirits.com/
- **Jury score:** 8.09 overall. Design 8.25, Usability 7.54, Creativity 8.50, Content 8.28.
- **Capture:** **gated.** Both the sandbox and Firecrawl got a full-screen **"YOUR BROWSER IS NOT SUPPORTED"** page (Charles Rosie display face, wine-dark background). The experience needs WebGL capabilities that software GL does not provide.
- **What it is:** a spirits brand; its full experience is WebGL.

## What was measurable
- The gate page itself: 12 requests, 562 KB JS, LCP 133 ms.
- **Bundle eases:** `0.22,1,0.36,1` ×2, `0.23,1,0.32,1` and `0.17,0.84,0.44,1`. All are strong out-curves, consistent with the rest of the sample.
- The gate text has no focusable element (all 12 tab presses land on `body`).

## Works
- Jury scores are among the highest (Design 8.25, Creativity 8.50).

## Doesn't
- **Hard failure for reach:** any visitor whose browser or GPU fails the check sees only a refusal. There is no fallback (still image, product list, age gate with shop link).
- For a product that sells, this is the clearest "what not to do" in the sample.

## Evidence
- `../data/summaries/santioni-spirits.txt`, `../data/visual_notes.md`.
