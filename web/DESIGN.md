# DESIGN.md – droned

> Arver Rettvis sitt designsystem (DESIGN.md i github.com/Maisenna/rettvis). Tokens, typografi,
> knapper, mørk seksjon og CTA-kort er kopiert uendret inn i `src/app/globals.css`. Denne fila beskriver bare det som er nytt.

## Prinsipper
1. **Rolig og lys**, som Rettvis: varm off-white, nesten sort tekst, grønn aksent bare for handling.
2. **Rødt og gult betyr nivå.** `--risk-high` = Alarm, `--risk-mid` = Advarsel, grå = Info. Aldri brukt til pynt.
3. **Ærlig om hva som ikke virker.** Dekningstabellen viser «Nei» og «Delvis». Resultatene viser det som ikke holder.
4. **Kartet er en planskisse**, ikke kartfliser: ingen ekte adresse, ingen eksterne kall, virker uten nett.

## Nye tokens
| Token | Verdi | Rolle |
|---|---|---|
| `--risk-high-bg` | `#FDECEA` | Flate bak Alarm (fra Rettvis DESIGN.md) |
| `--risk-mid-bg` | `#FDF3E1` | Flate bak Advarsel (fra Rettvis DESIGN.md) |
| `--ok-bg` | `#E8F1EC` | Flate bak Bestått (fra Rettvis DESIGN.md) |

## Komponenter
| Komponent | Spesifikasjon |
|---|---|
| Nivåmerke | Pille 24 px, 13 px/500. Alarm: trekant. Advarsel: rute. Info: prikk. Tekst alltid med |
| Varselstripe | Full bredde over kartet, farge etter høyeste nivå, `role="status"` |
| Kart (PlanMap) | SVG i meter, nord opp. Sone = `--surface-warm` med `--ink`-kant. Kamera-vifte i `--accent` med lav dekning. Pilot: stiplet sirkel med radius = presisjon (500 m) til alarm, så punkt og strek til dronen. Tekst ca. 12 px uansett skjermbredde |
| Avspiller | Pilleknapper 44 px, glidebryter, fart 1× / 4× / 16×, «Neste varsel» |
| Dekningstabell | Tabell på desktop, stablede rader på mobil (ingen sideveis rulling) |
| Resultatrad | Tall stort i tabelltall, tittel, tekst, kilde, og statusmerke |

## Sider
1. **Forsiden:** kunngjøringslinje → meny → hero med kartbilde fra demoen → videobånd (stille løkke, merket «Illustrasjon», pauseknapp, stillbilde ved redusert bevegelse) → fire fakta → «Hva den ser» (T1–T5) → «Slik virker det» (4 steg, forklaringsvideo, arkitekturtegning) → «Målte resultater» (med to diagrammer) → «Pakker» (tre kort med bilde) → mørk seksjon «Lov og personvern» → CTA-kort med nærbilde → bunntekst.
2. **/pakker:** tre pakkekort (bilde, innhold, hva den ser, grenser, «Be om tilbud») → «I alle pakker» → tre stedsbilder → tilbudsskjema.
3. **/dashbord:** innlogget kunde med anlegg: live. Alle andre: demo-avspilling av kampdag-scenariet.
4. **/logg-inn:** lenke på e-post, bare for inviterte.
5. **/sikkerhet:** personvern (også live-data og tilbud), lov, grenser.

## Bilder
- Laget med Higgsfield (GPT Image 2.6; video: Seedance 2.5). Rå filer i `design/retningsbilder/`, WebP og AVIF i tre bredder i `public/bilder` (`scripts/optimize_images.py`), video i `public/video`.
- Forklaringsvideoen (36 s, uten lyd) lages i `video/` i rotmappa med Remotion. Spilles bare når brukeren trykker, og har tekstversjon.
- Diagrammer tegnes i kode. Ett hovedtall i aksentgrønt, resten grått. Hvert diagram har tabellvisning, og tallene sjekkes av `src/lib/charts.test.ts`.
- Alle AI-bilder har merket «Illustrasjon» og alt-tekst som starter med «Illustrasjon». De viser ikke ekte installasjoner.
- Ingen tekst, logoer eller merkenavn i bildene. Palett: varm offwhite, steingrå, mørkegrønn (`--accent`).

## Åpne valg
- **[VELG]** Endelig navn og domene (`droned` er arbeidsnavn).
- **[VELG]** Antall enheter i hver pakke og «I alle pakker» (`src/content/packages.ts`) er forslag.
- **[VELG]** Hvor lenge tilbudsforespørsler lagres. Forslag: 12 måneder (`supabase/migrations/0001_init.sql`, skjemateksten og /sikkerhet).
- **[VELG]** E-postvarsel når et tilbud kommer inn (Resend eller Postmark). Nå lagres forespørselen bare i Supabase.
- Valgt: live-data via Supabase EU, der anleggsserveren sender maskerte data. Bilder fra Higgsfield.

## Forbud
Som Rettvis (AI-Look Ban): ingen lilla gradienter, glødende knapper, fire tallkort på rad, eller serif-overskrift med ett kursivt ord. Ingen tall uten kilde.
