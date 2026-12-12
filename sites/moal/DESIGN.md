# moal – designsystem

moal følger referansen (launch.joinautopilot.com) så tett som mulig i oppsett, mål og bevegelse. Målte verdier og seksjon-for-seksjon-beskrivelse står i `docs/kartlegging-launch-joinautopilot.md`. Her er det som gjelder i koden.

## Tokens (`src/app/globals.css`)
- Farger: mørk `#0d0d0d`, lys `#f1f2f3`, flate `#fcfcfc`, grønn `#3cbe69`, kort `#181818e6`. Mørkt tema er standard; `[data-theme="light"]` bytter rollene.
- Skrift: Geist 400. Overskrifter: h1 5.75→8.75rem (lh 1, ls −0.06em), h2 3.5→5rem, h3 2.375→3.5rem, h4 1.75→2rem, h5 1.25→1.375rem. Brødtekst 0.875→1rem, lh 1.3.
- Rutenett: 12 kolonner (4 på mobil), kant 1→2rem, mellomrom 1→1.75rem.
- Radius stor 1.5625rem. Uskarphet 1rem og 1.875rem.
- Tider: .15/.3/.45/.6/.9/1.2 s. Kurver: `--ease` (.5,0,0,1), custom, outExpo, inOutExpo, bounceSmooth.

## Sidestruktur
1. Lasteskjerm: tekst, merke, ordmerke og prosent. Teller i minst 2,4 s, flimrer ut og åpner seg fra midten.
2. Hero (250svh, festet): WebGL med film av en fiktiv person, prikkraster, åpning fra midten og en sky av app-kort. Aksjebånd, tittel, ordmerke og Launch-knapp.
3. Steg-filmen (12,7 skjermer, festet): tre filmer, stegpiller, flimrende titler, inntektsring rundt rattet som vokser til en bue, kortet «Your turn to lead» mens rammen krymper.
4. Lys del: kapital (to påstander og telefon), Guide-historier (karusell), tall (tellere), legender (bånd), FAQ.
5. Bunn: festet bakgrunnsbilde med lysring, telefon som bytter skjerm, og footer med gradvis uskarphet bak.

## Forbud
- Ingen referanse-kode, -tekst, -bilder, -skrift eller -logo.
- Ingen ekte personer. Ingen tall uten «PLASSHOLDER».
- Ingen hardkodede farger utenfor tokens, bortsett fra telefon-mocken (egen tegning).

## [VELG]
- Ordet «Guide» (referansen bruker «Pilot»).
- Geist i stedet for FK Grotesk (lisensiert skrift).
- Historiene bruker stillbilder med sakte zoom, ikke video.
