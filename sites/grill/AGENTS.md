# Regler for kodeagenter i Glød

## Arbeidsmåte
- **Design er alltid første prioritet.** Ideen i `DESIGN.md` («siden er en glødeskala») styrer oppsett, skrift, farger, bilder og bevegelse. Fart og tilgjengelighet løses innenfor designet, ikke ved å gjøre det kjedeligere.
- Lag en plan og vis den før du bygger noe stort. Spør før valg som er vanskelige å endre: datamodell, innlogging, betaling, lagringsregion.
- Gjør bare det som er bedt om. Ikke endre design, farger eller tekst på eget initiativ. Åpne designvalg merkes **[VELG]** og avgjøres av brukeren.
- Si fra når noe ikke er ferdig eller ikke er testet. Vis bevis (test, skjermbilde, logg) før du sier at noe virker.

## Innhold
- All tekst i grensesnittet er norsk bokmål, kort og enkel. Tekst ligger i `src/content/side.ts`.
- Ikke finn på tall, anmeldelser, stjerner, kundelogoer, sitater, sertifikater, helse- eller juridiske påstander. Plassholdere merkes «PLASSHOLDER».
- Temperaturene på glødeskalaen er omtrentlige glødefarger og står alltid med «ca.». De er ikke påstander om grillen.

## Teknikk og sikkerhet
- Aldri hemmeligheter i koden. Bruk miljøvariabler og hold `.env.example` oppdatert.
- Alle tabeller med kunde- eller brukerdata har RLS fra første migrasjon. Databaseendringer er en ny nummerert fil i `supabase/migrations/`. Ikke rediger en migrasjon som er kjørt.
- Siden skal kjøre uten Supabase-nøkler (demomodus og 503 fra API-et).
- Ren logikk ligger i `src/lib/` med test ved siden av.

## Design
- Alle farger og mål kommer fra tokens i `src/app/globals.css`. Glødeskalaen er `--g0` til `--g5`.
- Mobil først. WCAG 2.1 AA. Brødtekst minst 16 px på mobil. Aldri `user-scalable=no`.
- Bevegelse slås av med `prefers-reduced-motion: reduce`. Ordmerket faller da tilbake til stillbilde.
- AI-Look Ban: ingen lilla gradienter, glødende knapper, fire tallkort på rad eller serif-overskrift med ett kursivt ord. Se forbudene i `DESIGN.md`.

## Ferdig når
```bash
npm test
npx eslint src
npm run build
```
For UI-endringer: se siden på 390, 768 og 1440 px, med tastatur, fokus, kontrast og redusert bevegelse. Ta skjermbilder som bevis. Mål Works- og Award-score med `research/awwwards/tools/`.
