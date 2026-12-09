# droned – nettside og dashbord

Nettsiden og demo-dashbordet for drone-deteksjonssystemet i rotmappa (`dronedetect/`). Samme oppsett og stil som Rettvis.

## Kom i gang
```bash
npm install
npm run dev        # http://localhost:3000
```
Ingen miljøvariabler trengs. Ferdig-sjekk: `npm test`, `npx eslint src`, `npm run build`.

## Hva som finnes
| Del | Hva |
|---|---|
| `src/app/page.tsx` | Forsiden: hva systemet ser (T1–T5), slik virker det, målte resultater, lov og personvern |
| `src/app/dashbord/` | Dashbordet: kart, aktive kontakter, varsellogg og kilder, som avspilling av kampdag-scenariet |
| `src/app/sikkerhet/` | Personvern, lov og grenser |
| `src/content/scenario.json` | Scenariet, laget av `scripts/export_scenario.py` med de ekte delene i systemet |
| `src/content/results.ts` | Tallene på forsiden. Testen sjekker dem mot `docs/results/` |
| `src/lib/` | Avspilling, kartgeometri, norsk tekst og personvernsjekk, med tester |

## Bruksscenariet: kampdag
Fem kontakter på fem minutter: (A) lovlig Remote ID-flyging 1,5 km unna, (B) Remote ID-drone som flyr inn over stadion,
(C) drone uten ID sett av kamera og hørt av mikrofon, (D) en fugl, og (E) en lyd som lurer mikrofonen.
Kamera og mikrofon er kjørt på opptak modellene ikke er trent på. Flyrutene og tidspunktene er satt opp for demoen.

Lag scenariet på nytt fra rotmappa:
```bash
.venv/bin/python scripts/export_scenario.py data/runs/halmstad/weights/best.pt data/halmstad_yolo ~/halmstad ~/esc50
```

## Tester (`npm test`)
- Scenariofila er gyldig, og varslene stemmer med nivåene i bildene.
- **Personvern:** ingen operatør-ID og ingen nøyaktig pilotposisjon uten alarm, i hvert eneste sekund av scenariet.
- Bruksscenariet viser det det skal: B gir alarm i sonen, A gir aldri varsel, og mikrofonen alene gir aldri alarm.
- Tallene på forsiden er de samme som i `docs/results/`.
- Avspilling, kartgeometri og norske tekster.

## Ikke ferdig
- Ingen live-data: dashbordet spiller bare av scenariet. Live-tilkobling (lokal server eller Supabase EU) er ikke valgt.
- Ingen bilder ennå, og navn, firmanavn og org.nr. er plassholdere.
- Personvernerklæring og vilkår må skrives før siden publiseres.
- Ikke publisert på Vercel.
