# moal

Designstudie i REA-modus: en landingsside som følger oppsettet, bevegelsen og rytmen til launch.joinautopilot.com, med egen tekst, egne bilder og film (Higgsfield), egen logo og navnet moal. moal er en demo og ikke en ekte investeringstjeneste.

## Kom i gang
```bash
npm install
npm run dev        # http://localhost:3000
npm test           # logikk i src/lib
npx eslint src
npm run build
```
Kopier `.env.example` til `.env.local` for å lagre ventelisten i Supabase. Uten nøkler svarer API-et 503 og skjemaet lagrer i nettleseren.

## Hva som finnes
- Lasteskjerm, WebGL-hero (three.js) med rulle-spolt film og kortsky, steg-film med automatiske overganger, inntektsring, lyse seksjoner, karusell, tellere, legendebånd, FAQ, bunn med footer.
- Venteliste i en dialog, `POST /api/venteliste`, Supabase-tabell med RLS (`supabase/migrations/0001_venteliste.sql`).
- Redusert bevegelse: ingen lasteskjerm, Lenis, WebGL eller spoling; steg-filmen vises som stillbilder.
- Kartlegging av referansen: `docs/kartlegging-launch-joinautopilot.md`.

## Ikke ferdig
- Alle tall, navn, portretter og juridisk tekst er PLASSHOLDER.
- Footer-lenker (Privacy, Terms osv.) peker ikke til ekte sider.
- Historiene har stillbilder, ikke video.
- Ikke deployet. Personvernerklæring, vilkår, firmanavn og org.nr. mangler før en eventuell lansering.
