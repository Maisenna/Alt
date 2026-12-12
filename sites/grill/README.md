# Glød – landingsside for en kullgrill (demo)

Glød er et demomerke. Produktet finnes ikke. Siden viser hvordan en produktside kan bygges med én tydelig idé, i stilen fra Awwwards-studien i `research/awwwards/`.

**Ideen:** siden er en glødeskala. Den varmes opp fra kaldt kull til hvit glød mens du ruller, i fargene smeder leser varme etter, og kjøles ned igjen etter skjemaet. Se `DESIGN.md`.

## Kom i gang

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # node --test på src/lib/*.test.ts
npx eslint src
npm run build
```

Siden kjører uten miljøvariabler. Da er skjemaet i demomodus (se under).

## Hva som finnes

- **Én side** (`src/app/page.tsx`) med åtte deler: meny, hero (svart), Varmen (mørk rød), Grillen (kirsebærrød), Materialene (oransje), Kvelden (gul), Forhåndsbestill (hvit) og Siste glør (tilbake til svart).
- **Ordmerket «GLØD»** (`src/components/Ordmerke.tsx` og `glod-motor.ts`): WebGL2 med en video av glør inni bokstavene. Pekeren er en blåsebelg som gjør glørne hvitere, og markøren på skalaen under viser hvor varme de er. Uten WebGL, uten JavaScript eller med «redusert bevegelse» fylles bokstavene med et stillbilde.
- **Glødeskalaen** som gjentakende element: i heroen, som fremdriftsviser i menyen (`Fremdrift.tsx`), som temperaturmerke i hver seksjon og som knappens hover.
- **Forhåndsbestilling**: skjema (`Bestillingsskjema.tsx`), validering (`src/lib/validering.ts`, med tester), API-rute (`src/app/api/forhandsbestilling/route.ts`) og Supabase-migrasjon med RLS (`supabase/migrations/0001_forhandsbestillinger.sql`).
- **Tekst og data** i `src/content/side.ts`, merkevaren i `src/brand.ts`.
- **Bilder**: rå filer i `design/retningsbilder/`, komprimert til WebP og AVIF med `python3 -I scripts/komprimer.py`. Alle bildene er laget med KI (GPT Image 2.6) ut fra samme produktbilde. Videoen er laget med KI og sløyfet med en overtoning i ffmpeg.
- **Skrift**: Big Shoulders Display, Big Shoulders Text og IBM Plex Mono, lagret lokalt i `src/app/fonter/` (OFL-lisens ligger ved).
- **Sikkerhetshoder** i `next.config.ts`: CSP, `nosniff`, `Referrer-Policy`, `frame-ancestors 'none'`. Vercel-region `arn1` (Stockholm).

## Demomodus

Uten `SUPABASE_URL` og `SUPABASE_SERVICE_ROLE_KEY` svarer API-et `503`. Skjemaet lagrer da i nettleseren (`localStorage`, nøkkel `glod-forhandsbestillinger`) og sier tydelig at ingenting er sendt.

## Målt (lokalt, produksjonsbygg)

Målt 12.12.2026 med verktøyene i `research/awwwards/tools/` og Lighthouse 12, mobil:

| Måling | Resultat |
|---|---|
| Works-score (rubrikk v1.0) | 88 av 100 |
| Award-score v1.0 / v1.1 | 4,05 / 3,53 av 10 (v1 av siden: 2,65 / 0,00) |
| Lighthouse ytelse (simulert) | 88. LCP 3,3 s, TBT ca. 230 ms, CLS 0,01 |
| Lighthouse LCP med devtools-struping | 1,8 s |
| Lighthouse tilgjengelighet / beste praksis | 100 / 100 |
| Lighthouse SEO | 63, fordi siden har `noindex` med vilje |
| Tekst med for lav kontrast | 0 av 48 |
| Tastatur | Alle stopp har synlig fokus |

## Ikke ferdig

- **Alt er plassholdere**: mål, vekt, pris, dato, firmanavn, org.nr. og e-post. Merket «PLASSHOLDER» på siden.
- **Bildene og videoen er laget med KI.** De må byttes med ekte foto før et ekte produkt lanseres.
- **CSP bruker `'unsafe-inline'` for skript**, fordi Next trenger innebygde skript for å starte siden. Med nonce må siden gjengis på serveren ved hver visning. Vurder dette før lansering.
- **Supabase er ikke koblet til.** Migrasjonen er ikke kjørt noe sted.
- **WebGL er bare testet i Chromium uten skjermkort** (programvare-GPU i en sky-container). Med Lighthouse sin devtools-struping fant den ingen rolig periode for TBT, fordi glørne tegnes hele tiden på CPU. Det må testes på ekte mobiler (Safari og Chrome) før lansering.
- **Simulert LCP er 3,3 s**, over grensen på 2,5 s. Den målte LCP med struping er 1,8 s. Forskjellen kommer fra at Lighthouse sin simulering regner med JavaScript og skrift.
- Personvernerklæring og vilkår mangler. Kjør legal-launch-check, backend-launch-check og landing-page-check før lansering.
