"""Bearing accuracy of the microphone array (SRP-PHAT) with real drone sound.

What is real and what is simulated
  * Source: real multirotor recordings, Halmstad audio (CC0), the 30 DRONE clips.
  * Noise: real everyday sound, ESC-50 (CC BY-NC, evaluation only), a different
    random clip on every microphone (uncorrelated noise, an approximation of diffuse noise).
  * Simulated: the array itself. Each microphone gets the drone clip delayed for a plane
    wave from a random direction (far field, free field, no reverberation, no wind).
    Real arrays also suffer reflections, wind and microphone mismatch, so treat these
    numbers as an upper bound on what a real array achieves.

Protocol (fixed before the run): 30 clips x 4 random directions (azimuth uniform 0-360,
elevation uniform 0-45 deg) x 1 s window, at each SNR. SNR is the drone-to-noise power
ratio per microphone over the full band. Two arrays: a small 6-mic circle (radius
4.63 cm, the size of common 6-mic USB boards) and a 4-mic circle of radius 35 cm.
A third test adds array imperfections, written down before running it: microphone
positions off by 3 mm (1 sigma, each axis), gains off by up to +-1 dB, and a ground
reflection (image source at -elevation, amplitude 0.6, array 3 m above ground), at 10, 0
and -5 dB diffuse SNR. The SRP-PHAT search still assumes the nominal geometry.
A second test puts one loud directional interferer (another ESC-50 clip as a plane wave
from a different random direction, 0 dB relative to the drone) on top of 10 dB diffuse noise.
Output: docs/results/acoustic_doa.json

Rotor-line mask (mode "rotor", added after the first run showed that a 0 dB interferer pulls
about a third of the bearings away; this paragraph was written before running it): the same
120 cases, with interferer directions drawn from seed 2, each scored twice on identical input,
once with plain SRP-PHAT and once with SrpPhat.estimate_rotor (f0 estimated from the audio,
no tuning). Conditions: interferer 0 dB + diffuse 10 dB, interferer +6 dB (louder than the
drone) + diffuse 10 dB, diffuse only at -10 dB, imperfect array at 0 dB, and noise only (no
drone; only the peak ratio is meaningful there). Reported side by side under "rotor_mask" in
the same file, with the share of cases where the mask found usable lines and the peak ratios
(used to check AcousticArrayDetector's min_peak_ratio). The mask's settings (line 3 dB above
an 80 Hz median floor, harmonic width +-3 % or 12 Hz, fallback below 4 line bins) were set
while looking at noise-free Halmstad drone clips, the same clips used as sources here; no
noisy or interferer case was looked at before this run.

Usage: python scripts/eval_doa.py HALMSTAD_AUDIO_DIR ESC50_AUDIO_DIR [rotor]
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import librosa
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from dronedetect.acoustic.doa import SrpPhat, circular_array, simulate_far_field  # noqa: E402

SR = 16000
SNRS = [20, 10, 5, 0, -5, -10]
ARRAYS = {"6mic_r4.6cm": circular_array(6, 0.0463), "4mic_r35cm": circular_array(4, 0.35)}


def az_err(a, b):
    return abs((a - b + 180) % 360 - 180)


def summary(errs):
    e = np.asarray(errs)
    return {"n": int(len(e)), "median_deg": round(float(np.median(e)), 1),
            "p90_deg": round(float(np.percentile(e, 90)), 1),
            "within_10deg": round(float(np.mean(e <= 10)), 3),
            "rms_of_errors_within_30deg": round(float(np.sqrt(np.mean(e[e <= 30] ** 2))), 1) if np.any(e <= 30) else None}


def main():
    halm, esc = Path(sys.argv[1]), Path(sys.argv[2])
    rotor_mode = len(sys.argv) > 3 and sys.argv[3] == "rotor"
    rng = np.random.default_rng(0)
    drones = sorted(halm.glob("DRONE_*.wav"))
    noises = sorted(esc.glob("*.wav"))
    src = [librosa.load(str(p), sr=SR, mono=True)[0] for p in drones]
    cases = []
    for k, y in enumerate(src):
        for _ in range(4):
            start = int(rng.integers(0, len(y) - SR))
            cases.append((k, y[start:start + SR].astype(float), float(rng.uniform(0, 360)), float(rng.uniform(0, 45))))
    noise_ids = rng.integers(0, len(noises), size=(len(cases), 7))
    noise_cache = {}

    def noise(i):
        if i not in noise_cache:
            z = librosa.load(str(noises[i]), sr=SR, mono=True)[0][:SR].astype(float)
            z = np.pad(z, (0, max(0, SR - len(z))))
            noise_cache[i] = z / (z.std() + 1e-9)
        return noise_cache[i]

    if rotor_mode:
        return rotor_mask(cases, noise_ids, noise)
    out = {"protocol": __doc__.split("Usage")[0].strip(), "arrays": {}}
    for name, geom in ARRAYS.items():
        est = SrpPhat(geom, SR)
        res = {}
        for snr in SNRS:
            errs = []
            for ci, (k, y, az, el) in enumerate(cases):
                sig = simulate_far_field(y / (y.std() + 1e-9), geom, az, el, SR)
                g = 10 ** (-snr / 20)
                n = np.stack([noise(int(noise_ids[ci, m])) for m in range(len(geom))]) * g
                errs.append(az_err(est.estimate(sig + n).azimuth_deg, az))
            res[f"snr_{snr}dB"] = summary(errs)
            print(name, snr, res[f"snr_{snr}dB"], flush=True)
        errs = []
        for ci, (k, y, az, el) in enumerate(cases):
            sig = simulate_far_field(y / (y.std() + 1e-9), geom, az, el, SR)
            iaz = (az + rng.uniform(40, 320)) % 360
            inter = simulate_far_field(noise(int(noise_ids[ci, 6])), geom, iaz, 0.0, SR)
            diffuse = np.stack([noise(int(noise_ids[ci, m])) for m in range(len(geom))]) * 10 ** (-10 / 20)
            errs.append(az_err(est.estimate(sig + inter + diffuse).azimuth_deg, az))
        res["interferer_0dB_plus_diffuse_10dB"] = summary(errs)
        print(name, "interferer", res["interferer_0dB_plus_diffuse_10dB"], flush=True)
        rr = np.random.default_rng(1)
        for snr in (10, 0, -5):
            errs = []
            for ci, (k, y, az, el) in enumerate(cases):
                real = geom + rr.normal(0, 0.003, geom.shape)
                gains = 10 ** (rr.uniform(-1, 1, len(geom)) / 20)
                yy = y / (y.std() + 1e-9)
                direct = simulate_far_field(yy, real, az, el, SR)
                extra = 2 * 3.0 * np.sin(np.radians(el)) / 343.0
                refl = simulate_far_field(np.roll(yy, int(round(extra * SR))), real, az, -el, SR) * 0.6
                n = np.stack([noise(int(noise_ids[ci, m])) for m in range(len(geom))]) * 10 ** (-snr / 20)
                errs.append(az_err(est.estimate(gains[:, None] * (direct + refl) + n).azimuth_deg, az))
            res[f"imperfect_array_snr_{snr}dB"] = summary(errs)
            print(name, "imperfect", snr, res[f"imperfect_array_snr_{snr}dB"], flush=True)
        out["arrays"][name] = res
    dst = ROOT / "docs" / "results" / "acoustic_doa.json"
    dst.write_text(json.dumps(out, indent=2, ensure_ascii=False))
    print("wrote", dst)


def rotor_mask(cases, noise_ids, noise):
    dst = ROOT / "docs" / "results" / "acoustic_doa.json"
    out = json.loads(dst.read_text())
    out["protocol"] = __doc__.split("Usage")[0].strip()
    res_all = {}
    for name, geom in ARRAYS.items():
        est = SrpPhat(geom, SR)
        rng = np.random.default_rng(2)
        rr = np.random.default_rng(3)
        conds = {"interferer_0dB_plus_diffuse_10dB": [], "interferer_plus6dB_plus_diffuse_10dB": [],
                 "diffuse_snr_-10dB": [], "imperfect_array_snr_0dB": [], "noise_only": []}
        for ci, (k, y, az, el) in enumerate(cases):
            yy = y / (y.std() + 1e-9)
            sig = simulate_far_field(yy, geom, az, el, SR)
            diffuse = np.stack([noise(int(noise_ids[ci, m])) for m in range(len(geom))])
            iaz = (az + rng.uniform(40, 320)) % 360
            inter = simulate_far_field(noise(int(noise_ids[ci, 6])), geom, iaz, 0.0, SR)
            real = geom + rr.normal(0, 0.003, geom.shape)
            gains = 10 ** (rr.uniform(-1, 1, len(geom)) / 20)
            extra = 2 * 3.0 * np.sin(np.radians(el)) / 343.0
            refl = simulate_far_field(np.roll(yy, int(round(extra * SR))), real, az, -el, SR) * 0.6
            inputs = {"interferer_0dB_plus_diffuse_10dB": sig + inter + diffuse * 10 ** (-10 / 20),
                      "interferer_plus6dB_plus_diffuse_10dB": sig + inter * 2.0 + diffuse * 10 ** (-10 / 20),
                      "diffuse_snr_-10dB": sig + diffuse * 10 ** (10 / 20),
                      "imperfect_array_snr_0dB": gains[:, None] * (simulate_far_field(yy, real, az, el, SR) + refl) + diffuse,
                      "noise_only": diffuse}
            for c, x in inputs.items():
                plain = est.estimate(x)
                masked, f0 = est.estimate_rotor(x)
                conds[c].append((az_err(plain.azimuth_deg, az), az_err(masked.azimuth_deg, az), f0,
                                 plain.peak_ratio, masked.peak_ratio, masked.method == "rotor_lines"))
        res = {}
        for c, rows in conds.items():
            a = np.array(rows, dtype=float)
            pr = lambda v: {q: round(float(np.percentile(v, q)), 2) for q in (10, 50, 90)}  # noqa: E731
            res[c] = {"plain": summary(a[:, 0]), "rotor_mask": summary(a[:, 1]),
                      "f0_median_hz": round(float(np.median(a[:, 2])), 1),
                      "peak_ratio_plain_pct": pr(a[:, 3]), "peak_ratio_rotor_pct": pr(a[:, 4]),
                      "share_with_lines": round(float(a[:, 5].mean()), 3)}
            if c == "noise_only":
                for m in ("plain", "rotor_mask"):
                    res[c].pop(m)
            print(name, c, res[c], flush=True)
        res_all[name] = res
    out["rotor_mask"] = res_all
    dst.write_text(json.dumps(out, indent=2, ensure_ascii=False))
    print("wrote", dst)


if __name__ == "__main__":
    main()
