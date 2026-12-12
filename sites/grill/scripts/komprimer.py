"""Lager WebP og AVIF i flere bredder fra råbildene i design/retningsbilder.

Kjør fra prosjektmappen:  python3 -I scripts/komprimer.py
"""
from pathlib import Path
from PIL import Image

RAA = Path("design/retningsbilder")
UT = Path("public/bilder")
UT.mkdir(parents=True, exist_ok=True)

# utfil -> (råfil, bredder)
BILDER = {
    "ovenfra": ("ovenfra.png", [640, 1080]),
    "detalj": ("detalj.png", [640, 1080]),
    "hytte": ("hytte-v2.png", [800, 1400, 2000]),
    "svaberg": ("svaberg.png", [800, 1400]),
    "vinter": ("vinter.png", [800, 1400]),
}


def lagre(bilde, navn, bredder):
    for b in bredder:
        h = round(bilde.height * b / bilde.width)
        liten = bilde.resize((b, h), Image.LANCZOS)
        liten.save(UT / f"{navn}-{b}.webp", "WEBP", quality=74, method=6)
        liten.save(UT / f"{navn}-{b}.avif", "AVIF", quality=55, speed=4)
    print(navn, bilde.size, "forhold", round(bilde.width / bilde.height, 4))


for navn, (fil, bredder) in BILDER.items():
    lagre(Image.open(RAA / fil).convert("RGB"), navn, bredder)

# Produktet er et utklipp: rydd bort nesten-gjennomsiktig støy og beskjær til selve grillen.
produkt = Image.open(RAA / "produkt.png").convert("RGBA")
a = produkt.getchannel("A").point(lambda v: 0 if v < 8 else v)
produkt.putalpha(a)
produkt = produkt.crop(a.point(lambda v: 255 if v > 24 else 0).getbbox())
lagre(produkt, "produkt", [640, 1080, 1600])
