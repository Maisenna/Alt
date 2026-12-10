"""Position from two bearings: how accurate, by distance and sensor pair (simulation).

Everything here is simulated and labelled as such. Two sensors stand BASELINE_M apart. A
drone is placed at a random direction (uniform over the half-plane in front of the pair) and a
given distance from the midpoint. Each sensor reports a bearing with an error drawn from that
sensor type's error model; fusion/geo.intersect_bearings intersects them (the same call the
fusion engine makes). One pair of rays, no Kalman smoothing over time, so this is the
single-update error; the engine's filter averages several updates.

Bearing error models
  camera:     Gaussian, sigma 1.0 deg (pinhole bearing plus mounting; assumed, not measured)
  microphone: taken from docs/results/acoustic_doa.json, 4-mic 35 cm array, imperfect array
              at 0 dB: with probability (1 - within_10deg) a uniform outlier over 360 deg,
              otherwise Gaussian with sigma = rms_of_errors_within_30deg; plus a 1.0 deg
              Gaussian mounting error (assumed).
Grid: distances 100, 200, 400, 800, 1500 m; baselines 50, 150, 300 m; pairs camera-camera,
camera-microphone, microphone-microphone; 4000 draws each, seed 0.
Reported per cell: share of draws that give a position (intersect_bearings refuses rays that
are near-parallel, behind a sensor or beyond 3 km), and median and 90th percentile of the
position error among those.
Output: docs/results/triangulation.json

Usage: python scripts/eval_triangulation.py
"""
from __future__ import annotations

import json
import math
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from dronedetect.fusion.geo import intersect_bearings  # noqa: E402

DISTANCES = [100, 200, 400, 800, 1500]
BASELINES = [50, 150, 300]
N = 4000
CAM_SIGMA = 1.0
MOUNT_SIGMA = 1.0


def mic_model():
    d = json.loads((ROOT / "docs" / "results" / "acoustic_doa.json").read_text())
    r = d["arrays"]["4mic_r35cm"]["imperfect_array_snr_0dB"]
    return {"sigma_deg": float(r["rms_of_errors_within_30deg"]), "outlier_p": 1.0 - float(r["within_10deg"])}


def draw_error(kind, rng, mic):
    if kind == "camera":
        return rng.normal(0, CAM_SIGMA)
    if rng.random() < mic["outlier_p"]:
        return rng.uniform(-180, 180)
    return rng.normal(0, math.hypot(mic["sigma_deg"], MOUNT_SIGMA))


def bearing(sn, se, tn, te):
    return math.degrees(math.atan2(te - se, tn - sn)) % 360


def main():
    rng = np.random.default_rng(0)
    mic = mic_model()
    sig = {"camera": CAM_SIGMA, "microphone": math.hypot(mic["sigma_deg"], MOUNT_SIGMA)}
    out = {"protocol": __doc__.split("Usage")[0].strip(), "microphone_model": mic, "cells": []}
    for a, b in [("camera", "camera"), ("camera", "microphone"), ("microphone", "microphone")]:
        for base in BASELINES:
            s1, s2 = (0.0, -base / 2), (0.0, base / 2)  # (north, east)
            for dist in DISTANCES:
                errs, got = [], 0
                for _ in range(N):
                    az = rng.uniform(-80, 80)  # in front of the pair (north half-plane)
                    tn, te = dist * math.cos(math.radians(az)), dist * math.sin(math.radians(az))
                    r1 = (s1[0], s1[1], bearing(*s1, tn, te) + draw_error(a, rng, mic), sig[a])
                    r2 = (s2[0], s2[1], bearing(*s2, tn, te) + draw_error(b, rng, mic), sig[b])
                    p = intersect_bearings([r1, r2])
                    if p is None:
                        continue
                    got += 1
                    errs.append(math.hypot(p[0] - tn, p[1] - te))
                e = np.array(errs)
                cell = {"pair": f"{a}-{b}", "baseline_m": base, "distance_m": dist, "draws": N,
                        "share_with_position": round(got / N, 3),
                        "median_error_m": round(float(np.median(e)), 1) if got else None,
                        "p90_error_m": round(float(np.percentile(e, 90)), 1) if got else None}
                out["cells"].append(cell)
                print(cell, flush=True)
    dst = ROOT / "docs" / "results" / "triangulation.json"
    dst.write_text(json.dumps(out, indent=1, ensure_ascii=False))
    print("wrote", dst)


if __name__ == "__main__":
    main()
