# droned – nettside og dashbord

Nettsiden og demo-dashbordet for drone-deteksjonssystemet i rotmappa (`dronedetect/`). Samme oppsett og stil som Rettvis.

## Kom i gang
```bash
npm install
npm run dev        # http://localhost:3000
```
Uten miljøvariabler kjører siden i demomodus: dashbordet spiller av scenariet, tilbudsskjemaet og
`/api/ingest` svarer 503, og innlogging er skjult. Ferdig-sjekk: `npm test`, `npx eslint src`, `npm run build`,
og `bash scripts/test-migrations.sh` for databasen (trenger lokal PostgreSQL).

## Hva som finnes
| Del | Hva |
|---|---|
| `src/app/page.tsx` | Forsiden: hva systemet ser (T1–T5), slik virker det, målte resultater, lov og personvern |
| `src/app/dashbord/` | Dashbordet: live for innloggede kunder, ellers avspilling av kampdag-scenariet |
| `src/app/pakker/` | Tre pakker og tilbudsskjema |
| `src/app/logg-inn/` | Innlogging med lenke på e-post (bare inviterte) |
| `src/app/api/tilbud/` | Lagrer tilbudsforespørsler i Supabase |
| `src/app/api/ingest/` | Tar imot fra anleggsserveren, kontrollerer og maskerer, lagrer |
| `src/app/sikkerhet/` | Personvern, lov og grenser |
| `supabase/migrations/` | Tabeller med RLS, mottaksfunksjon, sanntid og sletting etter 30 dager |
| `scripts/new-site.mjs` | Oppretter et anlegg, lager nøkkelen og inviterer kunden |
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

## Live-data
Anleggsserveren hos kunden sender maskerte spor, sensorstatus og varsler hit (`dronedetect/cloud/uplink.py`).
Lyd, video og radioopptak forlater aldri anlegget.

1. Lag et Supabase-prosjekt i EU (Stockholm, `eu-north-1`), og kjør `supabase/migrations/` i rekkefølge.
2. Sett de tre variablene i `.env.example` i Vercel (production), og bygg på nytt (NEXT_PUBLIC-verdier bakes inn ved bygging).
3. I Supabase → Authentication → URL Configuration: sett Site URL til nettsidens adresse og legg til `<adresse>/dashbord`.
4. Nytt anlegg: `SITE_ORIGIN=https://<adresse> node scripts/new-site.mjs --name "Navn" --email vakt@kunde.no`.
   Skriptet viser `DD_SITE_KEY` én gang. Den legges på anleggsserveren (se `docs/SETUP.md` del 9).
5. På anleggsserveren: `python -m dronedetect.doctor --site <fil> --online` skal si «the website accepted the site key».

Testet: hele kjeden fra anleggsserveren via `/api/ingest` til databasen, med maskering, RLS og brudd i nettet
(lokal PostgreSQL og en stand-in for PostgREST). Ikke testet: mot et ekte Supabase-prosjekt, innlogging og sanntid
i nettleseren, og `scripts/new-site.mjs`.

## Ikke ferdig
- Supabase-prosjektet er ikke opprettet ennå. Uten det kjører siden i demomodus.
- Navn, firmanavn, org.nr. og kontakt-e-post er plassholdere.
- Personvernerklæring og vilkår må skrives ferdig før siden markedsføres.
- Siden ligger bak Vercel-innlogging.
