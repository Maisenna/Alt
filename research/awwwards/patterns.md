# Motion pattern library

Built from the 30 captures in `data/summaries/` (24 Sites of the Month from Dec 2024 to Nov 2026, plus 6 award-winning shops). 25 captures are usable; 5 were blocked or down (see `teardowns/README.md`). Every value below was measured on a named site; the teardowns hold the context.

Each pattern lists:
- **Values:** the numbers to copy.
- **Seen on:** the sites that use it.
- **Helps / hurts:** what the data says.
- **For shops:** whether to use it on a page that has to sell.

## 0. What the jury rewards vs. what works

This decides how to use everything below, so it comes first.

Spearman correlation with the jury's overall score, across the 25 valid sites (in brackets: the 20 SOTM-only sites):

| Measure | ρ all | ρ SOTM only |
|---|---|---|
| Main-thread long tasks (ms) | **+0.62** | **+0.52** |
| Large WebGL canvases (>30 % of viewport) | **+0.55** | +0.16 |
| Share of images without alt text | +0.48 | +0.46 |
| Tiny tap targets on mobile | −0.23 | −0.31 |
| Desktop LCP | −0.08 | −0.02 |
| Keyboard focus visible | −0.21 | −0.11 |
| JS weight | +0.10 | −0.02 |

What this shows:
- **The jury rewards spectacle and barely registers speed or accessibility.**
  - Heavy WebGL work costs long tasks and usually leaves images without alt text, yet both go with *higher* scores.
  - LCP, JS weight and keyboard access have almost no relationship with the score.
- **Shops score lower:** a mean of 7.37 vs 7.77 for SOTM. The highest shop (Odd Ritual, 7.55) would be below every SOTM in the sample.

**Real users confirm it.** CrUX field data (phone, p75) exists for 17 of the winners. **15 of the 17 fail Core Web Vitals**; only Mindmarket and Dime pass.
- 13 of 17 have INP above 200 ms.
- 8 of 17 have LCP above 4 s.

See `checks.md`.

**Consequence for the product:** "make it win awards" and "make it work" are different scores, and the product must report both. The patterns below are marked by which score they move.

## 1. Easing vocabulary (used by every pattern)

The curves that recur across sites, counted in the shipped bundles:

| Name | cubic-bezier | Bundle count (site) | Character |
|---|---|---|---|
| Expo-out | `0.19, 1, 0.22, 1` | ×83 David Whyte, ×70 Floema, ×35 Terminal, intro of Outfit | Very fast start, long soft landing. **The house ease of award sites.** |
| Quint-out | `0.23, 1, 0.32, 1` | ×26 Permian, ×18 GQ, Siena links | Like expo-out, slightly firmer. |
| Quart-out | `0.25, 1, 0.5, 1` | Era (0.8 s links), Son Daven (0.6 s ×28) | Gentler out. |
| Back-out (overshoot) | `0.34, 1.56, 0.64, 1` | ×47 Shopify Renaissance, ×6 Floema, Son Daven | A small pop past the target. For cards and buttons. |
| Custom "Apple-ish" | `0.32, 0.72, 0, 1` | ×47 Odd Ritual | A fast, precise out-curve. |
| Custom | `0.32, 0.94, 0.6, 1` | ×81 Dime | Soft out, used for hover underline-grow. |
| Expo in-out | `0.87, 0, 0.13, 1` / `0.76, 0, 0.24, 1` | ×16 Outfit, Era | Symmetric. For things that leave **and** arrive (page wipes, sliders). |
| Sine in-out | `0.45, 0.05, 0.55, 0.95` | ×28 Immersive Garden (+ sine.inOut ×115) | Calm, filmic, for camera moves. |
| Material standard | `0.4, 0, 0.2, 1` | ×21 Pedestal, Terminal, Bruno | Neutral UI default. Reads as "app", not "award". |

GSAP name profiles also mark a site's personality:
- **power4.out / expo.out** (Lama Lama ×129 / ×78) — confident agency.
- **elastic.out** (Ponpon ×159) — cartoon.
- **power3.out** (Pedestal ×123) — product.
- **sine.inOut** (Immersive Garden ×115) — cinematic.

**Rule:** pick **one house out-curve** (usually expo-out or quint-out) and one in-out curve for transitions. Use them everywhere. The sites with one dominant curve (Floema, David Whyte, Dime, Renaissance, Odd Ritual) feel coherent.

**Durations seen as the house duration:**
- 500 ms (Floema ×46)
- 200–300 ms (Terminal ×114 / ×82)
- 300–400 ms (Dime)
- 800–1,000 ms (David Whyte, poetic)

Micro-interactions sit at 125–300 ms; reveals at 500–1,000 ms; intro and hero moves at 1.2–2 s.

## 2. Loader and intro

| Variant | Values | Seen on | Helps | Hurts |
|---|---|---|---|---|
| Branded loader (wordmark, glitch) | Still on screen at ~7 s | Son Daven, Siena (blank cream at 6 s) | Sets the mood | **Siena LCP 4.8 s.** Nothing to read or click. |
| Sound gate ("click to enable sound") | Click needed, settle ≈ 9.4 s | GQ × AP | Turns content into an event | No content without a click. 0/12 visible focus. |
| WebGL world, no DOM | Motion to 12.6 s | Bruno, Immersive Garden (LCP 6.2 s), Why Zero | Highest creativity scores | Black page on weak GPUs, for crawlers and for link previews. |
| Content-first hero with an animated intro | First change 0.2–0.6 s; intro 2 s expo-out with 500 ms delay | Outfit, Lama Lama, Mindmarket, Era | Real LCP < 0.8 s **while** looking crafted | — |
| Hard browser gate | "Browser not supported" | Santioni | — | **Total loss** for anyone who fails the check. |

**For shops:** never block the first screen.
- Paint real HTML (the product photo and its name) first.
- Animate *over* it. Outfit and Lama Lama show it can be done: LCP 789 ms and 191 ms, with a 2 s choreographed intro running over the painted page.
- A loader is only acceptable if it lasts under 1 s and the page behind it is already usable.

## 3. Entrance and reveal (scroll-triggered)

**Values (median of the 10 sites with measurable fade reveals):**
- Start when the element's top reaches **~92 % of viewport height** (range 88–98 %). Elements animate just as they enter, not halfway up.
- Travel of **~250 px** (230–450 px).
  - Lama Lama 233 px @ 97 %
  - Mindmarket 239 px @ 92 %
  - David Whyte 241 px @ 91 %
  - Montfort 251 px @ 97 %
  - Terminal 446 px @ 96 %
- Opacity 0→1 plus a translate-Y of 40–80 px, eased with the house out-curve over 0.6–1.0 s. Stagger lines and words with SplitText (Era, Son Daven, Lando, Odd Ritual).
- Variants:
  - **Clip-path reveals** of images (Era clipPath ×3; Outfit 13 clip reveals plus 6 scale animations, the highest motion energy in the sample).
  - **SVG line draws** (Era strokeDasharray 0.8 s; Renaissance strokeDashoffset 3 s ×21).

**Helps:**
- Paces long pages.
- On shops, **clip-revealing product images** (Outfit) makes motion sell the product.

**Hurts:**
- A reveal that starts too late (Tracing Art @ 76 %; Anime.js @ 16 %) leaves blank space on screen.
- Revealing *text* that people came to read slows them down.

**For shops:**
- Use reveals on imagery and section headings only.
- Never on price, the add-to-cart button or the size selector. Those must be there at paint.

## 4. Scroll-linked motion

### 4a. Smooth scroll (Lenis)
- **Values:** `lerp: 0.1` (Lando), `lerp: 0.15` (GQ), or `duration: 1.2` (Era, Son Daven, David Whyte) / `duration: 1` (Renaissance, Siena).
- **Measured feel:** a 400 px wheel tick reaches 90 % at:
  - +349 ms (Floema)
  - +387 ms (Montfort)
  - +600 ms (Terminal)
  - +622 ms (David Whyte)
- **Rule of thumb:** a 90 % time under ~400 ms feels "smooth"; over 600 ms feels "floaty and slow".
- **For shops:** fine on desktop at a short duration (≤1.0). Leave native scroll on touch (Lenis default).

### 4b. Parallax and pinning (GSAP ScrollTrigger)

| Site | ScrollTriggers | Pinned | Horizontal | Parallax (slower / with / faster) |
|---|---|---|---|---|
| Son Daven | 205 | 11 | 10 | 11 / 3 / – |
| Era | 178 | 6 | 8 | 16 / 12 / – |
| Floema | – | 43 | 0 | 44 / – / – |
| Mindmarket | – | 7 | 0 | 8 / 14 / 17 |
| Odd Ritual | 13 | 0 | **145** | – / 150 / – |
| Renaissance | – | 12 | 5 | 12 / 5 / – |

- Scrub values seen: `0.5`, `1`, `true` (Era 0.5, Son Daven true/1, Odd Ritual 1).
- **Helps:** a story with chapters (Era's residences, Son Daven's investment pitch, Floema's catalogue).
- **Hurts:**
  - Pinned chapters make pages long (Oryzo 49,967 px, Renaissance 54,949 px).
  - The browser's scrollbar becomes useless.
  - Mobile pinning often breaks (Son Daven mobile: 146/174 text samples under 12 px).
- **For shops:**
  - Horizontal product rows on vertical scroll (Odd Ritual) work for a *lookbook*.
  - Product lists and the PDP must scroll normally, with no pins.

### 4c. Scroll-linked image work
- Scale animations: Tracing Art (7 artworks zoom), Outfit (6).
- Filter tweens: Son Daven's `blackPoint`/`whitePoint` ×5 (photos develop as you scroll).
- **For shops:** subtle scale (1.1 → 1.0) on lifestyle imagery is cheap and effective.

## 5. Cursor and hover

**Cursor follower (custom cursor element), measured for a 783 px mouse jump:**

| Site | t50 | t90 | Feel |
|---|---|---|---|
| Odd Ritual | 123 ms | 273 ms | Responsive; fine for a shop |
| Montfort | 159 ms | 457 ms | Fast start, long tail |
| Terminal | 181 ms | 374 ms | Good |
| Lama Lama | 228 ms | 228 ms | Tight |
| Siena | 297 ms | 719 ms | Floaty, cinematic |
| David Whyte | 386 ms | 386 ms | Slow, matches the poetry |
| Why Zero | 541 ms | 541 ms | **Laggy**, and the native cursor is hidden |

- **Rule:** t90 ≤ 400 ms for anything people point at. Never hide the native cursor unless the follower is that fast. Only Why Zero hides it, and it has the slowest follower.

**Hover transitions:**
- **Colour and opacity:** 125–200 ms ease-out. Anime.js `color 0.125s` ×101; Odd Ritual `opacity 0.125s` ×80.
- **Transform pops:** back-out 400–500 ms (Renaissance `transform 0.5s cubic-bezier(0.34,1.56,0.64,1)` ×20; Mindmarket 400 ms overshoot).
- **Underline grow:** `background-size 0.4s cubic-bezier(0.32,0.94,0.6,1)` (Dime ×62).
- **Slow "engineered" colour:** 0.75 s `cubic-bezier(0.65,0.05,0,1)` (Lando). Only works for a brand with that personality.

**For shops:** hover must confirm in ≤ 200 ms. Product-card image swap or zoom on hover is standard and expected.

## 6. Page transitions

| Site | Router | Click → URL change | → motion settled |
|---|---|---|---|
| Lama Lama | Swup | 219 ms | **0.9 s** |
| Montfort | – | 711 ms | 1.2 s |
| Terminal | Nuxt | 106 ms | 2.0 s |
| Era | Barba | 144 ms | 2.8 s |
| Odd Ritual | Barba | 128 ms | 2.8 s |
| Floema | Nuxt | 106 ms | 2.9 s |
| Mindmarket | Swup | 853 ms | 3.5 s |
| Ponpon | Nuxt | 104 ms | 3.9 s |
| Outfit (to /bag) | Next | 1,324 ms | 4.3 s |
| Permian (to /shop) | Next | 1,512 ms | 4.5 s |
| GQ | Nuxt | – | 9.4 s |
| Dime | Shopify | – | 9.7 s |
| Renaissance | Next | – | 10.7 s |

- **Median settle: 3.6 s.**
- **Rule:**
  - The URL should change in under 250 ms.
  - The new page should be readable in under 1 s, with any decorative motion finishing over it.
  - Lama Lama (0.9 s) shows a stylish transition doesn't need to be slow.
- **For shops:** the transitions to the cart and to the product list matter most, and the two shops above are the slowest there:
  - Outfit takes 1.3 s before the URL even changes on the way to the bag.
  - Permian takes 1.5 s on the way to /shop.
  - That time is lost on every purchase. Use a ≤ 300 ms wipe, or none.

## 7. WebGL

- **Seen on:**
  - Bruno (whole site)
  - Immersive Garden, Why Zero, GQ, Oryzo (scroll-driven 3D product)
  - Lando (helmet)
  - Montfort (landscape)
  - Ponpon (canvas comic plus Matter.js physics)
  - Mindmarket (Rive characters)
- **Values:** long tasks 2.4–8.9 s in the lab (software GL; a real GPU will be lower, but mid-range phones are closer to the lab).
- **Helps:** the strongest single predictor of a high jury score (see §0).
- **Hurts:**
  - No content without a capable GPU (Santioni gate, Bruno's black page, Immersive Garden LCP 6.2 s).
  - Alt text is usually missing (Immersive Garden 39/39, Bruno 41/44, Oryzo 17/18).
- **For shops:**
  - Use a WebGL *hero object* (Lando's helmet, Oryzo's coaster) on top of a normal HTML page, with a static image fallback.
  - Never a WebGL-only shop.

## 8. Reduced motion

Only **2 of 25** sites actually cut GSAP work under `prefers-reduced-motion`:
- Era: 86 → 36 tweens.
- Son Daven: 101 → 36 tweens.

Others have the CSS rules (Dropbox 23, GQ 27, Son Daven 19, Renaissance 11), but on Renaissance the WAAPI count is *higher* under reduced motion (64 vs 57).

**Rule:** gate GSAP with `gsap.matchMedia()` on `(prefers-reduced-motion: no-preference)`. Keep the cross-fades and drop the movement.

## 9. Imagery (what the winners show)

- **One hero idea, full-bleed:**
  - Era's arch mask
  - Lama Lama's back-lit portrait
  - Montfort's misty mountain
  - Permian's macro sole
  - Terminal's dusk truck
- **The catalogue as the hero:** Floema's floating product cut-outs.
- **Humour or concept beats budget:** Oryzo's cork coaster; Renaissance's changelog as a book.
- **Shops that sell in the first screen:**
  - Outfit: product row under the fold.
  - Odd Ritual: editorial photo plus SHOP NOW.
  - Permian: CTA and social proof.
- **Shops that hide it:**
  - Dime: shipping modal over the hero.
  - Serotoninn and Permian: cookie dialogs.

**Weight:** the winners routinely ship 20–60 MB of images and video (Era 62 MB, Son Daven 32 MB, Siena 53 MB, Serotoninn 64.5 MB, Pedestal 368 MB of autoplay video). Lab LCP hides this, because the first image paints fast and the rest streams in. On mobile data it is the main cost.
