<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Regler for kodeagenter i moal

moal er en designstudie (REA-modus) etter launch.joinautopilot.com. Oppsett, rekkefølge, mål og bevegelse følger kartleggingen i `docs/kartlegging-launch-joinautopilot.md`. Tekst, bilder, film, logo og navn er egne. Ingen kode, tekst, bilder, skrift eller logo er kopiert fra referansen.

## Arbeidsmåte
- **Design er alltid første prioritet.** Når noe avviker fra referansen, sammenlign side om side (1440 og 390) før du endrer.
- Lag en plan og vis den før du bygger noe stort. Spør før valg som er vanskelige å endre: datamodell, innlogging, betaling, lagringsregion.
- Gjør bare det som er bedt om. Åpne designvalg merkes **[VELG]** og avgjøres av brukeren.
- Si fra når noe ikke er ferdig eller ikke er testet. Vis bevis (test, skjermbilde, logg).

## Innhold
- Teksten på siden er engelsk, som referansen (brukerens valg). All tekst ligger i `src/content/side.ts`.
- Ikke finn på tall, anmeldelser, kundelogoer, sitater eller juridiske påstander. Alle tall, personer og portretter er fiktive og merket «PLASSHOLDER» eller «Fictional».
- Ikke bruk ekte personers navn eller bilder. Ikke bruk referansens navn, logo, tekst eller skrift (FK Grotesk). Skriften er Geist.

## Teknikk og sikkerhet
- Aldri hemmeligheter i koden. Bruk miljøvariabler og hold `.env.example` oppdatert.
- Tabeller med brukerdata har RLS fra første migrasjon. Nye endringer er en ny nummerert fil i `supabase/migrations/`.
- Siden kjører uten Supabase-nøkler: API-et svarer 503 og ventelisten lagrer i nettleseren (demomodus).
- Ren logikk ligger i `src/lib/` med test ved siden av.

## Bevegelse
- Lenis (lerp 0.1) + GSAP ScrollTrigger, satt opp én gang i `src/components/rulling.ts`.
- Hero og steg-filmen har automatiske overganger (`autoSegment`): ett rulletrinn inne i et segment spiller resten av det låst og lineært, som referansen. Segmentene står i `src/lib/steg.ts`.
- `prefers-reduced-motion: reduce` slår av lasteskjerm, Lenis, WebGL, spoling og overganger. Steg-filmen blir tre stillbilder.

## Ferdig når
```bash
npm test
npx eslint src
npm run build
```
For UI-endringer: se siden på 390 og 1440 px side om side med referansen, med tastatur, fokus, kontrast (axe) og redusert bevegelse. Ta skjermbilder som bevis.
