# Regler for kodeagenter – droned (web/)

Samme oppsett og regler som Rettvis.

## Arbeidsmåte
- Lag en plan og vis den før du bygger noe stort. Spør før valg som er vanskelige å endre: datamodell, innlogging, live-data, lagringsregion.
- Gjør bare det som er bedt om. Ikke endre design, farger eller tekst på eget initiativ. Åpne designvalg merkes **[VELG]**.
- Si fra når noe ikke er ferdig eller ikke er testet. Vis bevis (test, skjermbilde, logg) før du sier at noe virker.

## Innhold
- All tekst i grensesnittet er norsk bokmål, kort og enkel.
- Ikke finn på tall, anmeldelser, kundelogoer, sitater eller sertifikater. Alle tall på siden kommer fra `docs/results/` i rotmappa, og `src/lib/results.test.ts` sjekker dem.
- Demoen bruker oppdiktede drone-ID-er og operatør-ID-er. Ingen ekte personer.
- Løfter på siden (lagringstid, maskering, «bare deteksjon») må stemme med koden i `dronedetect/`.

## Teknikk og sikkerhet
- Aldri hemmeligheter i koden. Hold `.env.example` oppdatert.
- Siden kjører uten nøkler: dashbordet spiller av `src/content/scenario.json`. Fila lages bare av `scripts/export_scenario.py` i rotmappa. Ikke rediger den for hånd.
- Ren logikk ligger i `src/lib/` med test ved siden av. Ny logikk får test og legges i `test`-skriptet.
- Hvis live-data kobles på senere: tabeller med persondata får RLS fra første migrasjon, og pilotposisjon maskeres på serveren, ikke i nettleseren.

## Design
- Følg DESIGN.md. Alle farger og mål kommer fra tokens i `globals.css`.
- Mobil først. WCAG 2.1 AA. Brødtekst minst 16 px på mobil. Aldri `user-scalable=no`.
- Nivå vises alltid med tekst og form, ikke bare farge.

## Ferdig når
```bash
npm test
npx eslint src
npm run build
```
For UI-endringer: se siden på 375 px og 1440 px, og ta skjermbilder som bevis.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
