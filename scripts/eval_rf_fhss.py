"""Evaluate the FHSS remote-control detector (dronedetect/rf/fhss.py) on real recordings.

PROTOCOL (written before any test-set result was looked at; do not change after the test run)

Data
  * RFUAV (Apache-2.0): 37 devices, raw IQ at 100 MS/s from a USRP X310. fetch_rfuav.py keeps
    the first second of every pack as a spectrogram (97.66 kHz bins, 81.92 us rows).
  * DroneRF background (CC BY 4.0): 2 x 41 segments of 0.25 s with no drone present
    (Wi-Fi, Bluetooth and other 2.4 GHz traffic on a university campus), fetch_dronerf_bg.py.
  * Synthetic Bluetooth scenes (dronedetect/rf/synth.py). Reported as synthetic.

Split (fixed before the test run)
  dev  = DEVENTION DEVO, FLYSKY FS I6X, FRSKY X14, FUTABA T14SG, RadioMaster TX16S, SIYI MK15,
         YUNZHUO H16 (controllers); DJI MINI3, DAUTEL EVO NANO (drones);
         DroneRF background, lower-band receiver segments 0..20 (folder L1).
  test = the other 28 RFUAV devices (24 controllers, 4 drones);
         DroneRF background L2 (lower 21..40), H1 and H2 (upper 0..40): 61 segments.
  Note: DJI AVATA2 pack 1 was viewed while the detector was written (a sanity check of the
  video-link branch). It stays in the test set and this is reported.

Windows
  0.2 s windows without overlap: 5 per RFUAV pack second, 1 per DroneRF segment.
  A device counts as detected when at least half of its windows (all packs) contain an
  fhss_control finding. The per-window rate is reported too.

Tuning (dev only)
  Grid: thr_db in {6, 8, 10}, min_period_score in {0.6, 0.7, 0.8}, min_freqs in {3, 5}.
  Rule: keep the settings with zero fhss_control windows on the dev background; among those
  take the most dev controllers detected, then the highest per-window rate on dev controllers,
  then the stricter setting (higher min_period_score, then higher thr_db, then higher min_freqs).
  The video-link rules are not tuned.
  AMENDMENT (before any test run): the first dev pass found zero-background settings
  nowhere on this grid; every setting flagged 4-21 of the 21 dev background windows. The
  background holds a narrowband emitter that hops every ~10.25 ms (most likely Bluetooth).
  Looking at dev windows only, the dev remote controls that the detector catches cleanly have
  near-perfect timing (period score 1.0) and are present through the whole window, while the
  background's periodic groups score 0.67-0.88, or 1.0 only when present in under half of
  the window. The grid is therefore replaced by:
    thr_db in {8, 10}, min_period_score in {0.7, 0.8, 0.9, 0.95}, min_freqs = 3,
    min_presence in {0.5, 0.85}
  with the same selection rule (ties: higher min_period_score, then higher min_presence, then
  higher thr_db). While looking at the background, test-set segments L_22 and L_25 were
  printed once at the default settings by mistake (both showed the ~10.25 ms emitter); they
  stay in the test set and this is reported.

Pass criteria (test, run once with the frozen settings)
  P1: at least 90 % of the 24 test controllers detected (22 or more).
  P2: at most 1 of the 61 test background windows has an fhss_control finding.
  Reported without a criterion: drones (any finding), video findings on background, synthetic
  Bluetooth scenes (BLE connection intervals 7.5 / 15 / 30 / 50 / 100 ms; BR/EDR busy and audio),
  and the detected share of test controllers after 6 / 12 / 18 dB of simulated attenuation
  (signal power above the per-bin noise floor scaled down; noise unchanged).

Usage
  python -I scripts/eval_rf_fhss.py dev  RFUAV_SPEC_DIR DRONERF_SPEC_DIR
  python -I scripts/eval_rf_fhss.py test RFUAV_SPEC_DIR DRONERF_SPEC_DIR
dev writes data/rf_fhss_dev.json (chosen settings; a copy of the run is in
docs/results/rf_fhss_dev.json); test reads it and writes
docs/results/rf_fhss.json.
"""
import itertools, json, sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from dronedetect.rf import synth  # noqa: E402
from dronedetect.rf.fhss import analyse, noise_floor, spectrogram_db  # noqa: E402

DEV_CONTROLLERS = ["DEVENTION DEVO", "FLYSKY FS I6X", "FRSKY X14", "FUTABA T14SG", "RadioMaster TX16S",
                   "SIYI MK15", "YUNZHUO H16"]
DEV_DRONES = ["DJI MINI3", "DAUTEL EVO NANO"]
DRONES = {"DJI MINI3", "DAUTEL EVO NANO", "DJI AVATA2", "DJI FPV COMBO", "DJI MAVIC3 PRO", "DJI MINI4 PRO"}
ALL_DEVICES = [
    "DAUTEL EVO NANO", "DEVENTION DEVO", "DJI AVATA2", "DJI FPV COMBO", "DJI MAVIC3 PRO", "DJI MINI3",
    "DJI MINI4 PRO", "FLYSKY EL 18", "FLYSKY FS I6X", "FLYSKY NV 14", "FRSKY X14", "FRSKY X20R",
    "FRSKY X9DP2019", "FUTABA T10J", "FUTABA T14SG", "FUTABA T16IZ", "FUTABA T18SZ", "Herelink Hx4",
    "JR PROPO XG14", "JR PROPO XG7", "JUMPER T14", "JUMPER TProV2", "RadioMaster BOXER",
    "RadioMaster TX16S", "Radiolink AT10 II", "Radiolink AT9S Pro", "SIYI FT24", "SIYI MK15",
    "SIYI MK32", "SKYDROID H12", "SKYDROID T10", "WFLY ET10", "WFLY ET16S", "WFLY WFT09SII",
    "YUNZHUO H12", "YUNZHUO H16", "YUNZHUO H30"]
TEST_DEVICES = [d for d in ALL_DEVICES if d not in DEV_CONTROLLERS + DEV_DRONES]
WIN_S = 0.2
RFUAV_BIN, RFUAV_ROW = 100e6 / 1024, 1024 * 8 / 100e6
DRF_BIN, DRF_ROW = 40e6 / 410, 410 * 8 / 40e6
GRID = list(itertools.product([8.0, 10.0], [0.7, 0.8, 0.9, 0.95], [3], [0.5, 0.85]))


def slug(dev):
    import re
    return re.sub(r"[^A-Za-z0-9]+", "_", dev).strip("_")


def windows(db, row_s):
    w = int(round(WIN_S / row_s))
    return [db[k:k + w] for k in range(0, db.shape[0] - w + 1, w)]


def rfuav_windows(spec_dir, dev):
    out = []
    for f in sorted(Path(spec_dir).glob(slug(dev) + "__*.npz")):
        out += windows(np.load(f)["db"].astype(np.float32), RFUAV_ROW)
    return out


def dronerf_windows(spec_dir, receiver, seg_range):
    out = []
    for f in sorted(Path(spec_dir).glob(f"00000{receiver}_*.npz")):
        if int(f.stem.split("_")[1]) in seg_range:
            out += windows(np.load(f)["db"].astype(np.float32), DRF_ROW)
    return out


def kinds(win, bin_hz, row_s, p):
    return {x.kind for x in analyse(win, bin_hz, row_s, **p)}


def candidates(win, bin_hz, row_s, thr_db):
    """All periodic narrow-burst groups with their scores, so the grid can be applied offline.
    analyse() keeps a group exactly when score, distinct frequencies and presence pass."""
    found = analyse(win, bin_hz, row_s, thr_db=thr_db, min_period_score=0.0, min_freqs=0, min_presence=0.0)
    return [(x.details["period_score"], x.n_freqs, float(x.details["presence"])) for x in found if x.kind == "fhss_control"]


def hit(cands, p):
    return any(s >= p["min_period_score"] and f >= p["min_freqs"] and pr >= p["min_presence"] for s, f, pr in cands)


def attenuate(db, att_db):
    floor = noise_floor(db)[None, :]
    lin, fl = 10 ** (db / 10), 10 ** (floor / 10)
    return 10 * np.log10(np.maximum(lin - fl, 0) * 10 ** (-att_db / 10) + fl)


def device_rates(spec_dir, devices, p, att_db=0.0):
    res = {}
    for d in devices:
        ws = rfuav_windows(spec_dir, d)
        if not ws:
            res[d] = None
            continue
        ks = [kinds(attenuate(w, att_db) if att_db else w, RFUAV_BIN, RFUAV_ROW, p) for w in ws]
        fh = sum("fhss_control" in k for k in ks)
        res[d] = {"windows": len(ks), "fhss_windows": fh, "video_windows": sum("video" in k for k in ks),
                  "any_windows": sum(bool(k) for k in ks), "detected": fh >= len(ks) / 2}
    return res


def background(ws, p):
    ks = [kinds(w, DRF_BIN, DRF_ROW, p) for w in ws]
    return {"windows": len(ks), "fhss_windows": sum("fhss_control" in k for k in ks),
            "video_windows": sum("video" in k for k in ks)}


def wilson(k, n, z=1.96):
    if n == 0:
        return [None, None]
    p = k / n
    c = (p + z * z / (2 * n)) / (1 + z * z / n)
    h = z * np.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return [round(max(0, c - h), 4), round(min(1, c + h), 4)]


def run_dev(rf_dir, drf_dir):
    bg = dronerf_windows(drf_dir, "L", range(0, 21))
    ctl = {d: rfuav_windows(rf_dir, d) for d in DEV_CONTROLLERS}
    print("dev background windows", len(bg), {d: len(w) for d, w in ctl.items()}, flush=True)
    cache = {}
    for thr in sorted({g[0] for g in GRID}):
        cache[thr] = {"bg": [candidates(w, DRF_BIN, DRF_ROW, thr) for w in bg],
                      "ctl": {d: [candidates(w, RFUAV_BIN, RFUAV_ROW, thr) for w in ws] for d, ws in ctl.items()}}
    rows = []
    for thr, score, nf, pres in GRID:
        p = {"thr_db": thr, "min_period_score": score, "min_freqs": nf, "min_presence": pres}
        c = cache[thr]
        per = {d: (sum(hit(x, p) for x in ws), len(ws)) for d, ws in c["ctl"].items() if ws}
        row = {"params": p, "bg_fhss": sum(hit(x, p) for x in c["bg"]), "bg_windows": len(bg),
               "controllers_detected": sum(k >= n / 2 for k, n in per.values()), "controllers": len(per),
               "window_rate": round(sum(k for k, _ in per.values()) / max(1, sum(n for _, n in per.values())), 4),
               "per_device": per}
        rows.append(row)
        print(json.dumps(row), flush=True)
    ok = [r for r in rows if r["bg_fhss"] == 0]
    if not ok:
        print("no setting has zero dev background windows; stopping", flush=True)
        (ROOT / "data" / "rf_fhss_dev.json").write_text(json.dumps({"chosen": None, "grid": rows}, indent=1))
        return
    best = max(ok, key=lambda r: (r["controllers_detected"], r["window_rate"], r["params"]["min_period_score"],
                                  r["params"]["min_presence"], r["params"]["thr_db"]))
    drones = device_rates(rf_dir, DEV_DRONES, best["params"])
    out = {"chosen": best["params"], "grid": rows, "dev_drones": drones}
    (ROOT / "data" / "rf_fhss_dev.json").write_text(json.dumps(out, indent=1))
    print("chosen", best["params"], best["controllers_detected"], "/", best["controllers"], flush=True)


def synthetic(p, seeds=range(5)):
    cases = {f"ble_interval_{int(ms) if ms == int(ms) else ms}ms": (lambda s, ms=ms: synth.ble_connection(interval_s=ms / 1e3, seed=s))
             for ms in (7.5, 15, 30, 50, 100)}
    cases["bt_classic_busy_dh1"] = lambda s: synth.bt_classic(mode="dh1", seed=s)
    cases["bt_classic_audio_dh5"] = lambda s: synth.bt_classic(mode="dh5", seed=s)
    cases["rc_fhss_reference"] = lambda s: synth.rc_fhss(seed=s)
    out = {}
    for name, make in cases.items():
        ks = [kinds(spectrogram_db(make(s)), RFUAV_BIN, RFUAV_ROW, p) for s in seeds]
        out[name] = {"windows": len(ks), "fhss_windows": sum("fhss_control" in k for k in ks)}
        print("synthetic", name, out[name], flush=True)
    return out


def run_test(rf_dir, drf_dir):
    p = json.loads((ROOT / "data" / "rf_fhss_dev.json").read_text())["chosen"]
    print("frozen settings", p, flush=True)
    controllers = [d for d in TEST_DEVICES if d not in DRONES]
    drones = [d for d in TEST_DEVICES if d in DRONES]
    ctl = device_rates(rf_dir, controllers, p)
    for d, v in ctl.items():
        print(d, v, flush=True)
    dr = device_rates(rf_dir, drones, p)
    bg = dronerf_windows(drf_dir, "L", range(21, 41)) + dronerf_windows(drf_dir, "H", range(0, 41))
    b = background(bg, p)
    print("background", b, flush=True)
    got = {k: v for k, v in ctl.items() if v}
    n_det = sum(v["detected"] for v in got.values())
    win_k = sum(v["fhss_windows"] for v in got.values())
    win_n = sum(v["windows"] for v in got.values())
    att = {}
    for a in (6, 12, 18):
        r = device_rates(rf_dir, list(got), p, att_db=a)
        att[f"{a}dB"] = {"detected": sum(v["detected"] for v in r.values()), "of": len(r),
                         "window_rate": round(sum(v["fhss_windows"] for v in r.values()) / max(1, sum(v["windows"] for v in r.values())), 4)}
        print("attenuation", a, att[f"{a}dB"], flush=True)
    syn = synthetic(p)
    result = {
        "protocol": "scripts/eval_rf_fhss.py docstring (pre-registered)",
        "settings": p,
        "data": {"rfuav": "kitofrank/RFUAV, Apache-2.0, first second of each pack",
                 "dronerf_background": "DroneRF (CC BY 4.0) background segments via HF mirror Goorm-AI-04/DroneRF; frequency scale assumed (real-valued 40 MS/s)"},
        "test_controllers": {"n": len(got), "missing_data": [k for k, v in ctl.items() if not v],
                             "detected": n_det, "detected_share": round(n_det / max(1, len(got)), 4),
                             "detected_share_ci95": wilson(n_det, len(got)),
                             "window_rate": round(win_k / max(1, win_n), 4), "windows": win_n,
                             "per_device": got},
        "test_drones": dr,
        "test_background": {**b, "fhss_rate_ci95": wilson(b["fhss_windows"], b["windows"])},
        "criteria": {"P1_controllers_detected_ge_90pct": n_det >= 0.9 * len(got),
                     "P2_background_fhss_windows_le_1": b["fhss_windows"] <= 1},
        "attenuation": att,
        "synthetic_bluetooth": syn,
        "notes": ["DJI AVATA2 pack 1 was viewed during development.",
                  "Synthetic Bluetooth results come from simplified models, not recordings."],
    }
    (ROOT / "docs" / "results" / "rf_fhss.json").write_text(json.dumps(result, indent=1, default=float))
    print(json.dumps(result["criteria"]), flush=True)


if __name__ == "__main__":
    {"dev": run_dev, "test": run_test}[sys.argv[1]](sys.argv[2], sys.argv[3])
