"""Live FPV / RC radio-link detector: complex IQ in, rf_spectrum detections out.

Input is raw complex float32 IQ (cf32) from any SDR tool that can write it to a pipe or file,
for example `rx_sdr -f 2440e6 -s 100e6 -F CF32 -` (SoapySDR) or `uhd_rx_cfile`. The receiver
must cover the band at the sample rate given here; 100 MS/s spans the whole 2.4 GHz ISM band,
lower rates see part of it and miss hops outside it.

Every 0.2 s window goes through fhss.analyse with the settings chosen on the development split
(docs/results/rf_fhss.json). A detection is sent when 2 of the last 3 windows contain the same
kind of link; this persistence rule is ours and was not part of the measured evaluation.

Run (on the machine with the SDR):
  rx_sdr -f 2440e6 -s 100e6 -F CF32 - | python -m dronedetect.rf.fhss_live \
      --fs 100e6 --center-hz 2440e6 --server http://SERVER:8000 --sensor-id sdr-roof --token ...
Add --bearing DEG when a directional antenna points at a known bearing.

Not run on hardware here: no SDR was available. The window logic is tested on synthetic IQ.
"""
from __future__ import annotations

import argparse
import json
import logging
import sys
import urllib.request
from collections import deque

import numpy as np

from ..core import Detection
from .fhss import analyse, spectrogram_db

log = logging.getLogger("fhss-live")
WINDOW_S = 0.2
NFFT, AVG = 1024, 8
LABELS = {"fhss_control": "fpv_control", "video": "video_link"}


class FhssNode:
    def __init__(self, sensor_id: str, fs: float, center_hz: float, bearing_deg: float | None = None,
                 k: int = 2, n: int = 3):
        self.sensor_id, self.fs, self.center = sensor_id, fs, center_hz
        self.bearing = bearing_deg
        self.k = k
        self.bin_hz, self.row_s = fs / NFFT, NFFT * AVG / fs
        self.win = int(round(WINDOW_S * fs / (NFFT * AVG))) * NFFT * AVG
        self._buf = np.zeros(0, dtype=np.complex64)
        self._hist = {kind: deque(maxlen=n) for kind in LABELS}

    def feed(self, iq: np.ndarray, t_end: float) -> list[Detection]:
        self._buf = np.concatenate([self._buf, np.asarray(iq, dtype=np.complex64)])
        out = []
        while len(self._buf) >= self.win:
            chunk, self._buf = self._buf[:self.win], self._buf[self.win:]
            t = t_end - len(self._buf) / self.fs
            found = {f.kind: f for f in analyse(spectrogram_db(chunk, NFFT, AVG), self.bin_hz, self.row_s,
                                                 f_offset_hz=self.center)}
            for kind, hist in self._hist.items():
                hist.append(kind in found)
                if kind in found and sum(hist) >= self.k:
                    f = found[kind]
                    out.append(Detection(
                        sensor_id=self.sensor_id, sensor_type="rf_spectrum", t=t, confidence=f.confidence,
                        label=LABELS[kind], bearing_deg=self.bearing,
                        extra={"period_ms": round(f.period_s * 1e3, 2) if f.period_s else None,
                               "n_freqs": f.n_freqs, "bw_mhz": round(f.bw_hz / 1e6, 2),
                               "f_center_mhz": round(f.f_center_hz / 1e6, 1), **f.details}))
        return out


def _post(server: str, token: str, items: list[dict]):
    req = urllib.request.Request(server.rstrip("/") + "/api/detections", data=json.dumps(items).encode(),
                                 method="POST", headers={"Content-Type": "application/json", "X-Sensor-Token": token})
    with urllib.request.urlopen(req, timeout=5) as r:
        r.read()


def main(argv=None):
    import time
    ap = argparse.ArgumentParser(description="cf32 IQ on stdin -> FPV/RC radio-link detections")
    ap.add_argument("--fs", type=float, required=True)
    ap.add_argument("--center-hz", type=float, required=True)
    ap.add_argument("--server", required=True)
    ap.add_argument("--sensor-id", required=True)
    ap.add_argument("--token", required=True)
    ap.add_argument("--bearing", type=float, default=None)
    a = ap.parse_args(argv)
    logging.basicConfig(level=logging.INFO)
    node = FhssNode(a.sensor_id, a.fs, a.center_hz, a.bearing)
    block = int(a.fs * 0.05)
    while True:
        raw = sys.stdin.buffer.read(block * 8)
        if not raw:
            break
        for d in node.feed(np.frombuffer(raw, dtype=np.complex64), time.time()):
            try:
                _post(a.server, a.token, [d.to_dict()])
            except OSError as e:
                log.warning("post failed: %s", e)


if __name__ == "__main__":
    main()
