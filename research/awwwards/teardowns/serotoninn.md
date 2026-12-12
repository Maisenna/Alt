# Serotoninn — e-commerce, SOTD Aug 2026

- **URL:** https://serotoninn.com/
- **Jury score:** 7.37 overall. Design 7.29, Usability 7.24, Creativity 7.76, Content 7.30.
- **Capture:** **partial.**
  - The desktop run got a bot "Security check" page, so there is no desktop motion data.
  - The mobile (iPhone 13) pass and Lighthouse did get through.
  - The visuals come from Firecrawl.
- **What it is:** a fashion label ("Where glam meets grunge").

## First screen (Firecrawl)
- Black condensed display type: "SEROTONINN", "WHERE GLAM MEETS GRUNGE" and "NEW DROP" in red.
- These sit around a split colour/greyscale model photo.
- A **cookie dialog covers the lower right**.

## Mobile (measured)
- Load 4.1 s and LCP 4,026 ms.
- **105 of 249 text samples are under 12 px** and 17 of 90 tap targets are tiny.
- Document height 7,904 px.

## Lighthouse (mobile lab)
- **Perf 36**, a11y 78, best practices 100, SEO 92.
- FCP 4,091 ms, **LCP 10,136 ms**, TBT 757 ms, CLS 0.113, Speed Index 13.5 s.
- **64.5 MB**, the heaviest page in the sample.

## Works
- A strong editorial attitude: condensed type plus the split image.

## Doesn't
- 64.5 MB, a 10 s LCP and a11y 78 (the lowest Lighthouse accessibility score of the shops).
- The cookie dialog hides part of the first screen.

## Field data (CrUX, phone, p75, 2026-11-12 to 2026-12-09)
- LCP 7.44 s (poor); INP 250 ms (needs improvement); CLS 0.07 (good).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/serotoninn.txt`, `../data/visual_notes.md`.
