"""Raw Higgsfield images (design/retningsbilder/*.png) -> WebP and AVIF in several widths for the
website (web/public/bilder). Run: .venv/bin/python scripts/optimize_images.py"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "design" / "retningsbilder"
OUT = ROOT / "web" / "public" / "bilder"
WIDTHS = {"hero": [960, 1600, 2400], "pakke": [480, 800, 1200], "scene": [640, 1100, 1600]}

OUT.mkdir(parents=True, exist_ok=True)
for png in sorted(SRC.glob("*.png")):
    kind = png.stem.split("-")[0]
    im = Image.open(png).convert("RGB")
    for w in WIDTHS[kind]:
        if w > im.width:
            continue
        r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        r.save(OUT / f"{png.stem}-{w}.webp", quality=78, method=6)
        r.save(OUT / f"{png.stem}-{w}.avif", quality=55)
    print(png.stem, im.size)
