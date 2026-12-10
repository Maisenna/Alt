"""Download the DroneRF background recordings (no drone present; Wi-Fi, Bluetooth and other
2.4 GHz traffic) and keep each 0.25 s segment as a power spectrogram.

Source: DroneRF, Al-Sa'd et al. 2019, Qatar University, CC BY 4.0
(data.mendeley.com/datasets/f4c2b4n755/1), read through the Hugging Face mirror
Goorm-AI-04/DroneRF because Mendeley is not reachable from the build environment.
Folders: "RF Data_00000_L1" + "RF Data_00000_L2" = lower-band receiver, segments 0..40;
"RF Data_00000_H1" + "FR Data_00000_H2" = upper-band receiver, segments 0..40.

Each CSV holds one row of 10 million real-valued samples. The paper states 40 MHz of bandwidth
per receiver; 10e6 samples per 0.25 s segment gives 40 MS/s. Real-valued samples only give an
unambiguous spectrum from 0 to fs/2 = 20 MHz, so the absolute frequency scale here is an
assumption; burst durations, widths in bins and hop timing do not depend on it.

Spectrogram: real FFT of 410 samples (97.6 kHz bins, close to the RFUAV grid of 97.66 kHz),
Hann window, 8 averaged (82 us per row), float16 dB.
Usage: python -I scripts/fetch_dronerf_bg.py OUT_DIR
"""
import json, subprocess, sys, urllib.parse
from pathlib import Path

import numpy as np

REPO = "https://huggingface.co/datasets/Goorm-AI-04/DroneRF/resolve/main/"
API = "https://huggingface.co/api/datasets/Goorm-AI-04/DroneRF/tree/main/"
ROOT = "Background RF activites"
FOLDERS = ["RF Data_00000_L1", "RF Data_00000_L2", "RF Data_00000_H1", "FR Data_00000_H2"]
FS, NFFT, AVG = 40e6, 410, 8


def spectrogram(x):
    n = (len(x) // (NFFT * AVG)) * NFFT * AVG
    p = (np.abs(np.fft.rfft(x[:n].reshape(-1, AVG, NFFT) * np.hanning(NFFT), axis=2)) ** 2).mean(axis=1)
    return (10 * np.log10(p + 1e-20)).astype(np.float16)


def main():
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    work = out / "_work"; work.mkdir(exist_ok=True)
    for folder in FOLDERS:
        listing = subprocess.run(["curl", "-s", "-m", "60", API + urllib.parse.quote(f"{ROOT}/{folder}")],
                                 capture_output=True, text=True, check=True).stdout
        for item in json.loads(listing):
            name = item["path"].split("/")[-1]
            if not name.endswith(".csv"):
                continue
            dst = out / (name[:-4] + ".npz")
            if dst.exists():
                continue
            tmp = work / "seg.csv"
            subprocess.run(["curl", "-s", "-L", "--retry", "4", "-o", str(tmp),
                            REPO + urllib.parse.quote(item["path"])], check=True)
            x = np.loadtxt(tmp, delimiter=",", dtype=np.float32).ravel()
            db = spectrogram(x)
            meta = {"source": "DroneRF background (CC BY 4.0)", "file": item["path"], "fs_assumed": FS,
                    "n_samples": int(len(x)), "nfft": NFFT, "avg": AVG, "real_valued": True,
                    "receiver": "L" if "L" in name.split("_")[0] else "H"}
            np.savez_compressed(dst, db=db, meta=json.dumps(meta))
            tmp.unlink()
            print(name, db.shape, flush=True)


if __name__ == "__main__":
    main()
