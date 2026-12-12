# Teardown: hva Glød tar fra Awwwards-studien

Kilde: `research/awwwards/` (30 nettsteder, mønstre i `patterns.md`, rubrikk i `rubric.md`). Dette er mønstre, ikke merkevarer. Ingen kode, tekst eller bilder er kopiert.

## Hvorfor v1 ble forkastet

Første versjon fulgte mønstrene som en sjekkliste og optimaliserte for Works-scoren: ingen WebGL, standardskrift (Geist), vanlig oppsett og bilder der grillen var en generisk kulegrill som ikke var lik fra bilde til bilde. Den målte godt (Works 88), men hadde ingen egen idé. Brukeren kalte den «100 % AI slop», og det var riktig.

Lærdommen ble en regel i `AGENTS.md`: design er første prioritet. Først kommer én idé, så tre retninger å velge mellom, og så et lite, strengt system rundt ideen.

## Mønstre som er brukt, og hvordan

| Mønster i studien | I Glød |
|---|---|
| Én helteidé i full bredde (§9) | Ordet «GLØD» fyller første skjerm, med glør inni bokstavene |
| WebGL-helteobjekt oppå en vanlig HTML-side, med stillbilde som reserve (§7) | Ordmerket er WebGL2 over en vanlig `<h1>`. Uten WebGL viser `<h1>` et stillbilde |
| Pekeren påvirker scenen (§5) | Pekeren er en blåsebelg som gjør glørne hvitere. Ingen egen markør, og vanlig peker beholdes |
| Én kurve i hele huset (§1) | `cubic-bezier(0.19, 1, 0.22, 1)`, bare på farge ved hover |
| Redusert bevegelse som faktisk kutter arbeid (§8) | Med `prefers-reduced-motion` starter ikke WebGL i det hele tatt |
| Rullingen forteller noe (§4) | Bakgrunnen varmes seksjon for seksjon, og markøren i menyen viser temperaturen. Siden bruker vanlig rulling, uten Lenis |

## Mønstre som er valgt bort

- **Laster og intro-animasjon (§2):** siden er ferdig ved første tegning.
- **Tekst som tones inn ved rulling (§3):** studien fant ingen sammenheng med jury-score, og det gjør siden tregere å lese.
- **Glatt rulling og festede seksjoner (§4a, §4b):** de koster mye arbeid på hovedtråden og hjelper ikke ideen.
- **Sideoverganger (§6):** siden har bare én side.

## Juryen mot brukerne

Studien viste at juryen belønner skuespill (lange oppgaver, stor WebGL-flate), mens 15 av 17 vinnere stryker på Core Web Vitals hos ekte brukere. Glød prøver å få begge deler: én WebGL-flate for idéen, og resten som rask, tilgjengelig HTML. Målingene står i `README.md`.
