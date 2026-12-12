# Glød – designsystem

Retning A, «Glødeskalaen», valgt av brukeren 12.12.2026 blant tre skisser (A Glødeskalaen, B Arbeidstegningen, C Kvelden).
Design er første prioritet: ideen styrer oppsett, skrift, farger, bilder og interaksjon. Fart og tilgjengelighet løses innenfor designet.

## Ideen

**Siden er en glødeskala.** Den varmes opp fra kaldt kull til hvit glød mens du ruller, i de fargene smeder leser varme etter.

- Første skjerm er svart. «GLØD» står i kjempestore bokstaver med levende glør inni.
- Musepekeren er en blåsebelg: der du fører den, blir glørne i bokstavene hvitere, og så kjøles de sakte ned igjen.
- Hver seksjon har sin temperatur. Bakgrunnen går fra svart til mørk rød, kirsebærrød, oransje, gul og hvit. Skjemaet ligger på det varmeste punktet.
- Etter skjemaet kjøles siden ned igjen til svart: spørsmål og bunn er «siste glør».

## Gjentakende element (atomet)

Fargefeltet fra glødeskalaen, seks felt fra svart til hvit. Det brukes som:

1. skalaen i heroen, der markøren «Glørne nå» viser hvor varme bokstavene er akkurat nå (blåsebelgen flytter den)
2. fremdriftsviser nederst i menyen: markøren varmes opp mens du ruller og kjøles ned igjen etter skjemaet, med temperaturen som tekst på store skjermer
3. temperaturmerket øverst i hver seksjon («ca. 800 °C · kirsebærrød»)
4. fyllet i knappen, som varmes ett trinn opp når du holder over den

## Farger (tokens i `globals.css`)

Glødefargene er omtrentlige farger for glødende metall og kull, slik smeder bruker dem. Temperaturene står alltid med «ca.».

| Token | Verdi | Trinn | Tekst på flaten |
|---|---|---|---|
| `--g0` | `#0e0c0b` | Svart, kaldt kull | `--aske` |
| `--g1` | `#3d0f06` | Mørk rød, ca. 600 °C | `--aske` |
| `--g2` | `#8e1c09` | Kirsebærrød, ca. 800 °C | `--aske` |
| `--g3` | `#e5450f` | Oransje, ca. 1 000 °C | `--sot` |
| `--g4` | `#ffa63a` | Gul, ca. 1 100 °C | `--sot` |
| `--g5` | `#fff1d9` | Hvit, ca. 1 300 °C | `--sot` |
| `--aske` | `#f1e8dd` | Lys tekst | |
| `--sot` | `#1a0b05` | Mørk tekst | |

- Seksjonene har én bakgrunn hver. Overgangen mellom dem er en myk gradient i toppen av hver seksjon, så siden «varmes» i stedet for å bytte farge.
- Dempet tekst har en fast farge per flate, regnet ut som en blanding av teksttokenet og flaten og sjekket mot AA (4,5:1): `#a29b94` på svart (7,1:1), `#bda99f` på mørk rød (7,4:1), `#e0c5b9` på kirsebærrød (5,5:1), ingen dempet tekst på oransje (mørk tekst gir bare 4,7:1), `#533212` på gul (5,9:1) og `#5c4e42` på hvit (7,2:1). Faste verdier i stedet for `color-mix`, fordi kontrastverktøy ikke alltid leser blandede farger riktig.
- Ingen lilla, ingen glød bak knapper, ingen ren svart eller ren hvit.

## Skrift

Én familie og én maskinskrift:

- **Big Shoulders Display 800** for ordmerket og visningstekst, **600** for seksjonstitler. Stram sporing (−0,01 til −0,02em), linjehøyde 0,78–0,9.
- **Big Shoulders Text 400/600** for brødtekst, ledetekst og skjema.
- **IBM Plex Mono 400/500** for maskintekst: temperaturer, mål, bildetekster, delelister.

Størrelser: ordmerke `clamp(…)` opp til ca. 560 px, seksjonstittel ca. 64–150 px, brødtekst 18–20 px (minst 17 px på mobil), mono 12–14 px. Ingenting mellom tittel- og visningsstørrelsen.

## Flate

Flat og linjert: hårstreker på 1 px, radius 0, unntatt pillknappen. Ingen skygger, ingen kort.

## Seksjoner

| # | Seksjon | Trinn | Innhold og grep |
|---|---|---|---|
| 0 | Meny | – | Ordmerke, fire lenker, knappen «Forhåndsbestill», glødeskala som fremdriftsviser |
| 1 | Hero | Svart | «GLØD» med glør i bokstavene og blåsebelgen (WebGL), skala med «Du er her», ledetekst, knapp |
| 2 | Varmen | Mørk rød | «Kull trenger tid.» Prosessen tegnet langs skalaen: tenn, hvit aske, flamme |
| 3 | Grillen | Kirsebærrød | Produktet som utklipp, stort, med henvisningslinjer i mono til lokk, håndtak, spjeld, trommel, ben |
| 4 | Materialene | Oransje | Ett nærbilde og en linjert tabell med mål (plassholdere) |
| 5 | Kvelden | Gul | Tre bruksbilder med samme grill: hytte, svaberg, vinter, med bildetekster |
| 6 | Forhåndsbestill | Hvit | Skjemaet, på det varmeste punktet |
| 7 | Siste glør | Tilbake til svart | Skalaen baklengs som seks striper (hvit til svart), spørsmål og svar, bunn med demomerking |

## Bevegelse

- Husets kurve: `cubic-bezier(0.19, 1, 0.22, 1)`. Hover under 200 ms, bare fargebytte.
- Siden er ferdig ved første tegning. Bare ordmerket lever: glørne i bokstavene (video) og blåsebelgen (WebGL).
- Uten WebGL, uten JavaScript eller med «redusert bevegelse»: bokstavene fylles med et stillbilde av glør, og blåsebelgen er av.
- Ingen inntoning av tekst. Fremdriftsviseren i menyen styres av et lite skript (`Fremdrift.tsx`), fordi seksjonene er ulikt høye og siden skal kjøles ned igjen etter skjemaet. Uten JavaScript vises skalaen uten markør.

## Bilder

Ett produkt i alle bilder: matt svart ståltrommel på tre skrå ben i ask med en svart stålring, flatt lokk med håndtak i ask og spjeld i børstet stål. Alle bildene er laget med GPT Image 2.6 ut fra samme produktbilde, i samme lys: lavt nøkkellys, dype skygger, glødeoransje som eneste mettede farge.

Rå filer ligger i `design/retningsbilder/`. Komprimert WebP og AVIF ligger i `public/bilder/`, laget med `scripts/komprimer.py`.

## Forbud

AI-Look Ban som i Rettvis: ingen lilla gradienter, glødende knapper, fire tallkort på rad eller serif-overskrift med ett kursivt ord. I tillegg: ingen versale etiketter over overskrifter, ingen 01/02/03 som pynt, ingen piler på knapper, ingen kort rundt alt.

## Ferdig når

`npm test`, `npx eslint src` og `npm run build` er grønne. Siden er sett på 390, 768 og 1440 px, med tastatur, fokus og kontrast sjekket, og med redusert bevegelse slått på. Works- og Award-score er målt med verktøyene i `research/awwwards/tools/`.
