# Siena Film Foundation — Site of the Month, Mar 2025

- **URL:** https://siena.film/
- **Jury score:** 7.90 overall. Design 7.99, Usability 7.61, Creativity 8.13, Content 8.00.
- **Capture:** valid, but scroll travel is only 151 px (a non-native scroller).
- **What it is:** a film production foundation's showcase of films.

## First screen
- A blank cream screen at ~6 s; the loader is still showing.

## Motion (measured)
- **Eases:** expo.out ×9. Beziers `0.77,0,0.17,1` (quart in-out) ×3, `0.23,1,0.32,1` ×3 and `0.19,1,0.22,1` ×3.
- **Links:** `opacity 0.6s cubic-bezier(0.23,1,0.32,1)` ×21.
- **Smooth scroll:** Lenis `duration: 1`.
- **Cursor follower:** t50 **297 ms**, t90 **719 ms**. The slowest settle measured: very floaty, cinematic.
- **Transition:** /films/savoy changes the URL after 231 ms.
- **Media:** 40.2 MB of video and 12.7 MB of images.

## Type, colour, imagery
- **Type:** NB International at 10 px for nearly all text; Neue Brücke for 10 chars. Tiny type, so the film stills carry everything.
- **Palette:** black and cream 250,247,239.
- **Imagery:** film stills and trailers.

## Works
- High scores across the board (Content 8.0). Film footage is the content, and the UI gets out of its way.
- 6 of 8 visible focus stops are fine.

## Doesn't
- **LCP 4.8 s on desktop and 4.3 s on mobile** because of the loader.
- **53 MB of media.**
- A 719 ms cursor-follower tail.

## Field data (CrUX, all, p75, 2026-11-12 to 2026-12-09)
- LCP 5.13 s (poor); INP 206 ms (needs improvement); CLS 0.65 (poor).
- Overall, the site **fails** Core Web Vitals.
- Source: Chrome UX Report data by Google, licensed under CC BY 4.0.

## Evidence
- `../data/summaries/siena-film-foundation.txt`, `../data/visual_notes.md`.
