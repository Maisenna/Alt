# Pedestal — e-commerce, SOTD Jan 2026

- **URL:** https://www.pedestal.com/
- **Jury score:** 7.23 overall. Design 7.34, Usability 7.14, Creativity 7.05, Content 7.39.
- **Capture:** valid, including Lighthouse.
- **What it is:** a direct-to-consumer brand selling a designer TV stand (Shopify).

## First screen
- A lifestyle photo of the stand in a Parisian room.
- The huge line "Designed all the way round".
- Channel thumbnails. The product is shown in use, not on white.

## Motion (measured)
- **Eases:** **power3.out ×123** (GSAP). Material-style beziers `0,0,0.2,1` ×23, `0.4,0,0.6,1` ×22 and `0.4,0,0.2,1` ×21.
- **Links:** `0.3s cubic-bezier(0.4,0,0.2,1)` ×131. Consistent, quiet.
- **Video:** **21 elements; 368 MB of media transferred** in the capture window, the largest in the sample by far.

## Type, colour, imagery
- **Type:** FK Display at **160 px, −6.4 px tracking** for headlines (544 chars at 160 px). Suisse Intl at 13 px uppercase for labels.
- **Palette:** off-white 250,250,250 and charcoal 33,33,33.
- **Imagery:** lifestyle interiors and product video.

## Lighthouse (mobile lab)
- **Perf 26**, a11y 94, best practices 75, SEO 92.
- FCP 1,975 ms, **LCP 13,614 ms, TBT 8,752 ms**, CLS 0.170, Speed Index 12.6 s. 18.7 MB.

## Works
- Lifestyle context answers "how does it look in my room?"
- Strong, simple type hierarchy.

## Doesn't
- **The worst-performing shop.** Autoplay video with no lazy-loading or poster strategy means 368 MB (desktop window) and a 13.6 s mobile LCP. Most mobile visitors will leave before the first product photo.
- Mobile CLS 0.164 and 12 of 182 tap targets tiny. Low contrast on 38 of 60 samples.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 2.17 s (good); INP 154 ms (good); CLS 0.18 (needs improvement).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/pedestal.txt`, `../data/visual_notes.md`.
