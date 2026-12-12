# Kartlegging: launch.joinautopilot.com → moal

REA-modus. Vi kopierer oppsett, struktur, mål og bevegelse. Vi kopierer **ikke** kode, tekst, bilder, video, 3D-modeller, logo eller den lisensierte skriften (FK Grotesk). Alle navn, tall, sitater og personer på moal er egne eller merket PLASSHOLDER.

Kilde: opptak med Playwright 12.12.2026 på 1440×900 og 390×844, `getComputedStyle` på 80 elementer, og lesing av CSS/JS-buntene (bare for å finne mål og tider).

## 1. Teknikk hos referansen

| Del | Hva de bruker | moal |
|---|---|---|
| Rammeverk | Webflow + egen ES-modul-bunt (OFF+BRAND) | Next.js 16 + TypeScript |
| Glatt rulling | Lenis (standard: `lerp 0.1`, `smoothWheel`) | Lenis, samme verdier |
| Animasjon | GSAP + ScrollTrigger + SplitText + CustomEase | GSAP + ScrollTrigger + SplitText (gratis) |
| Hero | Three.js: video av en mann (scrubbet `.webm`), GLB med svevende app-kort, KTX2-teksturer, egne shadere (preloader-sveip, prikkraster) | Three.js: egen video/bilde av en (fiktiv) person + svevende kort laget som teksturer i planet geometri |
| Steg-film | Rulle-scrubbet video, 720p, 48 fps, keyframe hver 4. bilde | Rulle-scrubbet video, egen film fra Higgsfield |
| Videohistorier | Mux-strømmer | Lokale korte MP4/WebM, PLASSHOLDER-personer |
| Tall | Henter `/api/platform-stats` | Faste PLASSHOLDER-tall i `src/content` |

## 2. Designsystem (målt)

### Farger
| Token | Verdi | Rolle |
|---|---|---|
| `--c-dark` | `#0d0d0d` | Mørk bakgrunn, tekst på lys |
| `--c-light` | `#f1f2f3` | Tekst på mørk, hvit knapp |
| `--c-surface` | `#fcfcfc` | Lys seksjonsbakgrunn |
| `--c-green` | `#3cbe69` | Positiv graf |
| `--c-grey` | `#181818e6` | Mørke kort (historiekort) |
| fg-muted | dark/light 60 % | Brødtekst, lenker |
| fg-subtle | dark/light 35–40 % | Fotnoter, inaktive steg |
| bg-muted | `#10101008` / light 4 % | Piller, telefonpanel |
| border-subtle | `#00000014` | Rutenettlinjer på lys |
| border | `#00000026` | |
| hover på lys | `#141414` | |
| hover på mørk | `#dcdde0` | |

### Skrift
FK Grotesk Regular (400), kun én vekt. **moal bruker Geist 400** (standard i oppsettet, gratis, nærmeste frie neo-grotesk). Alle størrelser er `clamp()` mellom 390 og 1440 px:

| Rolle | Mobil → PC | Linjehøyde | Sporing |
|---|---|---|---|
| h1 (ordmerke) | 5.75rem → 8.75rem (91 → 140 px) | 1 | -0.06em |
| h2 | 3.5rem → 5rem (56 → 80 px) | 1.02 | -0.05em |
| h3 | 2.375rem → 3.5rem (38 → 56 px) | 1.1 | -0.05em |
| h3-tight | samme | 1.02 | -0.05em |
| h4 | 1.75rem → 2rem (28 → 32 px) | 1.12 | -0.04em |
| h5 | 1.25rem → 1.375rem (20 → 22 px) | 1.24 | -0.02em |
| body-large | 1rem → 1.125rem | 1.2 | -0.02em |
| body | 0.875rem → 1rem | 1.3 | -0.01em |
| body-small | 0.75rem → 0.875rem | 1.2 | -0.01em |
| body-xs | 0.75rem → 0.8125rem | 1 | -0.01em |

Merk: på mobil er steg-titler og seksjonstitler 28 px (h4), og ordmerket er 91 px.

### Avstand og rutenett
- Grunnenhet 4 px. Margin `clamp(1rem, …, 2rem)` (16 → 32 px). Gutter `clamp(1rem, …, 1.75rem)`.
- 12 kolonner på PC, 4 på mobil.
- Seksjonsluft: fluid-xs 40→56, fluid-small 56→80, fluid-default 80→120, fluid-big 120→140 px.

### Radius og blur
- radius sm 4, md 10, lg 25 px. Piller er `høyde/2 − 1px`.
- blur subtle 0.25rem, default 1rem, strong 1.875rem. Glasspiller bruker `backdrop-filter: blur(2–16px)` og bg 4 % hvit.

### Bevegelse
- Varigheter: fast .15s, standard .3s, medium .45s, slow .6s, slower .9s, slowest 1.2s.
- Easinger: `--ease` (.5,0,0,1), `--ease-custom` (.215,.61,.355,1), outExpo (.19,1,.22,1), inOutExpo (1,0,0,1), bounceSmooth (.5,1.8,.62,1), bounceSoft (.4,1.65,.3,1), anticipate (.8,-.4,.5,1).
- Tekst-avsløring (CSS, per tegn/ord/linje med `--index × stagger`):
  - clip: translateY(120 %) + clip-path, 0.6 s, stagger linjer 80 / ord 40 / tegn 15 ms.
  - fade: translateY(120 %) + blur .5rem → 0, 1.2 s.
  - blur: blur .4rem → 0, 1.2 s, stagger 70/35/12 ms.
- «Flimmer»: tegnene dukker opp i tilfeldig rekkefølge med hard av/på (steps(1)). Brukes i lasteskjerm, steg-titler og «This is where it gets fun».
- Knappetekst «ruller»: hvert tegn har en kopi under seg og flyttes −100 % ved hover, 16 ms stagger.
- Pillene i aksje-båndet skaleres fra 0 → 1 (origo bunn) når siden er klar, 1.2 s.
- `prefers-reduced-motion`: alle varigheter settes til 0 s.

## 3. Komponenter (målt på 1440 / 390)

| Komponent | PC | Mobil |
|---|---|---|
| Header | fast, topp 27 px, høyde 30 | topp 16, høyde 44 |
| Logo-pille | 40×30, radius 14, bg light 4 % | 44×44, blur 16 |
| «Menu»-pille | 82×30 | strekker seg (304 px), blur 16 |
| Info-pille «Visuals are illustrative only» | 13 px tekst, ikon + tekst | skjult |
| Hovedknapp i header | lys `#f1f2f3`, tekst mørk 14 px, 121×30, radius 14 | 124×32 |
| `button--xl` (Launch) | 84 høy, padding 30/34, radius 41, glass blur 2 | 44 høy |
| `button--l` | 66 høy, radius 32, blur 8 | 44 høy |
| `button--m` | 43 høy, radius 23 | samme |
| Aksje-pille | 22 høy, 13 px versaler, 60 % tekst, bg 4 % | 12 px |
| Steg-chip | 52 høy aktiv, radius 25, fremdrift fyller som `scaleX` | 38 høy |
| Spørsmålskort | bg `#0d0d0d` 65 %, blur 30, radius 25, padding 32 | radius 19, padding 16 |
| Telefonpanel | bg 3 %, radius 48, padding 24 | radius 24 |
| Historiekort | 343×580, radius 47, bg `#181818e6`, media radius 41 | 343×567, radius 15 |
| Prikk (karusell) | 8×8, radius 3, opasitet .12, aktiv bred | samme |
| Pilknapp | 40×40, rund | samme |
| Statistikk-tall | 80 px | 56 px |
| FAQ-rad | tittel 22 px, ikon 40×40 rund bg 3 % | tittel 16 px |
| Footer-lenke | 16 px, 60 % | 14 px |

## 4. Sider og seksjoner (rekkefølge og høyde)

Dokumenthøyde 19 432 px på PC, 18 401 på mobil.

| # | Seksjon | Topp / høyde (PC) | Tema |
|---|---|---|---|
| 0 | Lasteskjerm | fast over alt, ca. 2.5 s | mørk |
| 1 | Hero | 0 / 2 250 (2.5 skjermer, festet) | mørk |
| 2 | Steg-film | 2 250 / 11 430 (12.7 skjermer) | mørk |
| 3 | «Det tok ham 10 år»-seksjon | 13 679 / 958 | lys |
| 4 | Historier (karusell) | 14 637 / 1 319 | lys |
| 5 | Tre tall | 15 957 / 601 | lys |
| 6 | Legender (rullebånd) | 16 558 / 788 | lys |
| 7 | FAQ | 17 345 / 747 | lys |
| 8 | Bunn-CTA + footer | 18 092 / 1 340 | mørk, foto |

Header bytter farge etter `data-theme` på seksjonen under (lys knapp på mørk, mørk knapp på lys).

### 0. Lasteskjerm
- Mørk bakgrunn med myk vignett. Midt: rundet firkant med rattikon (glass, 1 px kant).
- Venstre: overskriften i to linjer, avsløres med flimmer. Høyre: ordmerket.
- Nederst midt: prosent-teller (23 % → 100 %) i 11 px.
- Varighet: ca. 1.0 s video + 0.25–1.15 s sveip-overgang (shader). Teksten flimrer ut, hero-videoen sveipes inn fra midten.

### 1. Hero (festet, 2.5 skjermer)
- Fullskjerm WebGL: mann i profil mot høyre, prikkraster-overlegg, ca. 20 app-kort som svever i en sky rundt hodet (dybde, rotasjon, ulik skarphet). Diagonal stiplet linje fra nede til venstre.
- Øverst venstre (topp 142 px): aksje-bånd med 7 piller, maskert fade 15 % i kantene, 30 s per runde.
- Under: h4 «Instant access …» (32 px, bredde 272), brødtekst (16 px, 60 %), info-pille.
- Nederst venstre: ordmerket 140 px, «Launch»-knapp `button--xl` til høyre for det.
- Høyre kant: vertikal fremdriftsindikator (5 streker).
- Når man ruller: kamera beveger seg inn mot kortene, kortene flyr forbi, bildet går over i første steg.

### 2. Steg-film (festet, 12.7 skjermer)
- Fullskjerm scrubbet video. Tre steg med «avstand» 1, 3.5 og 12 (andel av total rullelengde).
- Nede venstre: steg-chips («Step 01», «02», «03»), aktiv chip er bred og fylles fra venstre etter fremdrift.
- Tittel (h3 56 px) skiftes med flimmer per tegn; brødtekst (16 px, 60 %) tones ut 0.12 s y −8, inn 0.22 s y +8, power2.out.
- Nede høyre: «Illustrative only»-merke.
- Steg 1: hender holder telefon, app-kort svever ut fra skjermen.
- Steg 2: nærbilde av telefon med graf, meglerlogoer flyter rundt.
- Steg 3: mann kjører bil i fjellet, lysende ring rundt rattet. Inntektsboks oppe til venstre: «You can earn ~$100 000/yr» med punkt på en bue «With 800 subscribers», som vokser til «~$10 000 000/yr» og «50 000». Buen er en tynn hvit linje over fjellet. Til høyre flimrer «This is where it gets fun.» inn.
- Til slutt: spørsmålskort nederst («It's your time …» + knapp), inn med scale .98 → 1, yPercent 10 → 0, 0.5 s bounceSmooth. Videoen skaleres ned til et rundet kort (radius 25) med marg.

### 3. Lys seksjon med telefon
- Delt 50/50 med tynne rutenettlinjer (border-subtle) rundt cellene.
- Venstre øverst: h3 «… took 10 years to raise $56M.» (bruker en ekte person, **vi bruker ikke det**). Venstre nederst: h3 «Users allocated $1B …» med linje-avsløring, og fotnote 14 px 35 %.
- Høyre: grått panel (radius 48) med en iPhone-ramme. Skjermen viser en portefølje med +133.4 % og en grønn graf. Info-pille oppe venstre i panelet.

### 4. Historier
- Midtstilt: øyenbryn-pille («Pilot Stories»), h2 80 px i to linjer.
- Karusell: aktivt kort i midten (343×580), kort ved siden av viser bare video og navn. Aktivt kort har video til venstre og info til høyre: navn (32 px), bio (60 %), tre nøkkeltall (etikett 16 px 60 %, verdi 22 px), «Inspired by this story?» + `button--m`.
- Under: pil venstre, prikker, pil høyre. Video har spill/pause, lyd og fremdriftslinje.

### 5. Tre tall
- Tre kolonner med vertikale skillelinjer. Etikett øverst (14 px 60 %), stort tall nede (80 px), «as of [dato]» under.
- Tellerne teller opp fra en lavere verdi når de kommer inn i bildet.

### 6. Legender
- Øyenbryn-pille venstre. Uendelig rullebånd til venstre: h2 80 px navn adskilt med komma, mellom hvert navn et avrundet gråtone-portrett 172×140 (radius 25, lett skygge).
- Under: kort tekst (16 px) og `button--m` «Explore …».
- **moal: fiktive navn og portretter, merket PLASSHOLDER.**

### 7. FAQ
- Venstre: h3 «Most Asked Questions.» Høyre (kolonne 5–12): «Showing 5 out of N items» + «View all»-pille, og fem rader med + i rund knapp. Klikk åpner svaret (accordion), ikonet roterer til ×.

### 8. Bunn-CTA og footer
- Fullbredde foto (mann i stol på en ås over en innsjø, myk morgen, lysende ring i himmelen).
- Venstre: h3 «Access … with a tap.» + `button--l`.
- Høyre: telefon som bytter skjerm hvert par sekunder (app-skjermer glir opp).
- Når man ruller videre, blir fotoet uskarpt (blur) og footeren legger seg over: tre kolonner med lenker, info-pille, lang ansvarsfraskrivelse (11 px, 60 %), ordmerke med ikon nede til høyre, «Site by …».

## 5. Hva moal bytter ut

| Referanse | moal |
|---|---|
| Navn «Autopilot», rattikon | «moal», eget ikon (en enkel, egen form) |
| FK Grotesk | Geist 400 |
| Ekte investorer og personer | Fiktive personer, merket PLASSHOLDER |
| Ekte tall ($12B osv.) | PLASSHOLDER-tall |
| Aksjetickere | Generiske pille-tekster (f.eks. sektorer) eller PLASSHOLDER |
| Filmer og foto | Egen film og bilder fra Higgsfield |
| Juridisk tekst | Egen kort PLASSHOLDER-tekst |
| «Launch a Fund» | Venteliste-skjema (demomodus uten Supabase) |
