"""Download RFUAV raw IQ packs (Apache-2.0, huggingface.co/datasets/kitofrank/RFUAV) one at a time,
keep the first second of each pack as a power spectrogram, and delete the raw data.

Spectrogram: 1024-point FFT at 100 MS/s (97.66 kHz bins), Hann window, 8 FFTs averaged
(81.92 us per row), stored as float16 dB with the pack's XML metadata.
Usage: python scripts/fetch_rfuav.py OUT_DIR [DEVICE ...]   (default: all devices)
"""
import json, os, re, shutil, subprocess, sys, urllib.parse
import numpy as np
from pathlib import Path

BASE = "https://huggingface.co/datasets/kitofrank/RFUAV/resolve/main/"
NFFT, AVG = 1024, 8


def devices():
    out = subprocess.run(["curl", "-s", "-m", "60",
                          "https://huggingface.co/api/datasets/kitofrank/RFUAV/tree/main"],
                         capture_output=True, text=True, check=True).stdout
    return [x["path"][:-4] for x in json.loads(out) if x["path"].endswith(".rar")]


def spectrogram(iq_path, seconds=1.0, fs=100e6):
    n_rows = int(seconds * fs) // (NFFT * AVG)
    win = np.hanning(NFFT).astype(np.float32)
    rows = []
    with open(iq_path, "rb") as f:
        for _ in range(n_rows):
            x = np.fromfile(f, dtype=np.complex64, count=NFFT * AVG)
            if len(x) < NFFT * AVG:
                break
            p = np.abs(np.fft.fft(x.reshape(AVG, NFFT) * win, axis=1)) ** 2
            rows.append(np.fft.fftshift(p.mean(0)))
    return (10 * np.log10(np.array(rows) + 1e-20)).astype(np.float16)


def meta(xml_text):
    return {k: v for k, v in re.findall(r"<(\w+)>([^<]*)</\1>", xml_text)}


def main():
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    work = out / "_work"
    for dev in (sys.argv[2:] or devices()):
        slug = re.sub(r"[^A-Za-z0-9]+", "_", dev).strip("_")
        if list(out.glob(slug + "__*.npz")):
            print("skip", dev, flush=True); continue
        shutil.rmtree(work, ignore_errors=True); work.mkdir()
        rar = work / "a.rar"
        subprocess.run(["curl", "-s", "-L", "--retry", "4", "-o", str(rar), BASE + urllib.parse.quote(dev) + ".rar"], check=True)
        names = subprocess.run(["bsdtar", "-tf", str(rar)], capture_output=True, text=True, check=True).stdout.split("\n")
        firsts = [n for n in names if re.search(r"_0-1s\.iq$", n)] or [n for n in names if n.endswith(".iq")][:3]
        xmls = [n for n in names if n.endswith(".xml")]
        subprocess.run(["bsdtar", "-xf", str(rar), "-C", str(work)] + firsts + xmls, check=True)
        rar.unlink()
        for n in firsts:
            pack = re.sub(r"_0-1s\.iq$|\.iq$", "", Path(n).name)
            xml = next((x for x in xmls if Path(x).stem == pack), None)
            m = meta((work / xml).read_text(errors="ignore")) if xml else {}
            fs = float(m.get("SampleRate", 100e6))
            S = spectrogram(work / n, fs=fs)
            np.savez_compressed(out / f"{slug}__{pack}.npz", db=S, meta=json.dumps(m | {"device": dev, "file": n}))
            print(dev, pack, S.shape, m.get("CenterFrequency"), fs, flush=True)
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    main()
