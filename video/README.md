# Forklaringsvideo (Remotion)

36 sekunder, 1280×720, uten lyd. Viser hvordan droned går fra sensor til vakt.
Bildene er Higgsfield-illustrasjonene fra `web/public/bilder` og er merket «Illustrasjon».
Kartet er tegnet i kode og merket «Forenklet animasjon». Nivåreglene i kartet
(info, advarsel innenfor 1 km, alarm inne i sonen) er de samme som på forsiden.

```bash
cd video
npm install
npm run studio    # forhåndsvisning
REMOTION_CHROME=/sti/til/chrome-headless-shell npm run render   # valgfritt: egen nettleser
cp out/forklaring.mp4 out/forklaring.webm ../web/public/video/
```

Plakatbildet `web/public/video/forklaring-plakat.webp` er `out/forklaring-plakat.png` lagret som WebP.

Remotion har egen lisens: gratis for privatpersoner og firma med opptil 3 ansatte,
ellers kreves firmalisens (se remotion.pro/license).
