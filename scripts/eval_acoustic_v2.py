"""Acoustic detector v2: rotor-line features, and a check for session leakage.

Protocol (written before the run; same data, model family and alarm rule as eval_acoustic.py):
  * Features: v1 (log-mel, comb, flatness, centroid, RMS) plus 4 rotor-line features
    (dronedetect/acoustic/features.py, window_features_v2).
  * Model: histogram gradient boosting with the same input gate as v1.
  * Two cross-validation schemes on the 90 Halmstad clips (CC0):
      random  - stratified 5-fold over clips, shuffled (what eval_acoustic.py does)
      blocks  - 5 folds of consecutive clip numbers per class (clips 1-6, 7-12, ...).
    Clips cut from one long recording sit next to each other, so random folds can put
    neighbours from the same session in train and test, which inflates scores (EchoHawk,
    arXiv 2606.29589). Block folds reduce that leakage. Halmstad does not publish session
    ids, so blocks are a proxy, not a guarantee.
  * Threshold: chosen on the BLOCK scheme's out-of-fold negatives, window false-alarm rate
    <= 2 %, never below 0.5. The final model (all 90 clips) runs once on ESC-50 at that
    threshold. ESC-50 (CC BY-NC) is evaluation only.
  * v1 is re-run under the block scheme too, so v1 and v2 compare like for like.
Output: docs/results/acoustic_v2.json (acoustic.json from v1 is left as it was).

Usage: python scripts/eval_acoustic_v2.py HALMSTAD_DIR ESC50_DIR
"""
from __future__ import annotations

import csv
import json
import sys
import warnings
from collections import defaultdict
from pathlib import Path

import numpy as np
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import StratifiedKFold

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
warnings.filterwarnings("ignore", category=FutureWarning)
from dronedetect.acoustic.detector import AcousticModel, InputGate, make_model, smooth_alarms  # noqa: E402
from dronedetect.acoustic.features import load_mono, window_features, window_features_v2  # noqa: E402
from scripts.eval_acoustic import K, N, TARGET_FPR, alarm_stats  # noqa: E402

CACHE = ROOT / "data" / "cache"


def feats(path: Path, tag: str, v: int) -> np.ndarray:
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / f"{tag}{'' if v == 1 else 'v2'}_{path.stem}.npy"
    if f.exists():
        return np.load(f)
    y = load_mono(str(path))
    x = window_features(y) if v == 1 else window_features_v2(y)
    np.save(f, x)
    return x


def folds(clips, scheme):
    labels = [c.name.split("_")[0] for c in clips]
    if scheme == "random":
        skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=0)
        return list(skf.split(np.zeros(len(clips)), labels))
    out = [([], []) for _ in range(5)]
    for cls in sorted(set(labels)):
        idx = sorted([i for i, l in enumerate(labels) if l == cls], key=lambda i: clips[i].name)
        for k in range(5):
            block = idx[k * len(idx) // 5:(k + 1) * len(idx) // 5]
            out[k][1].extend(block)
    allidx = set(range(len(clips)))
    return [(np.array(sorted(allidx - set(te))), np.array(sorted(te))) for _, te in out]


def cv(X, labels, splits):
    oof = [None] * len(X)
    for tr, te in splits:
        Xtr = np.concatenate([X[i] for i in tr])
        ytr = np.concatenate([[labels[i]] * len(X[i]) for i in tr])
        mdl = AcousticModel(make_model("hgb").fit(Xtr, ytr), 0.5, K, N, gate=InputGate(Xtr))
        for i in te:
            oof[i] = mdl.predict_windows(X[i])
    wp = np.concatenate(oof)
    wy = np.concatenate([[labels[i]] * len(X[i]) for i in range(len(X))])
    neg = np.sort(wp[wy == 0])
    thr = max(0.5, float(neg[int(np.ceil((1 - TARGET_FPR) * len(neg))) - 1]) + 1e-6)
    r = {"window_auc": round(float(roc_auc_score(wy, wp)), 4), "threshold": thr}
    r.update(alarm_stats(oof, labels, thr))
    return r


def main(halmstad: Path, esc50: Path):
    clips = sorted((halmstad / "Data" / "Audio").glob("*.wav"))
    labels = np.array([1 if c.name.startswith("DRONE") else 0 for c in clips])
    rows = list(csv.DictReader(open(esc50 / "meta" / "esc50.csv")))
    out = {"protocol": __doc__.split("Usage")[0].strip()}
    for v in (1, 2):
        X = [feats(c, "halm", v) for c in clips]
        for scheme in ("random", "blocks"):
            r = cv(X, labels, folds(clips, scheme))
            out[f"v{v}_{scheme}"] = r
            print(f"v{v} {scheme}", json.dumps(r), flush=True)
        thr = out[f"v{v}_blocks"]["threshold"]
        Xall = np.concatenate(X)
        yall = np.concatenate([[labels[i]] * len(X[i]) for i in range(len(clips))])
        model = AcousticModel(make_model("hgb").fit(Xall, yall), thr, K, N, gate=InputGate(Xall),
                              meta={"trained_on": "Halmstad audio (CC0), 90 clips", "features": f"v{v}"})
        probs = [model.predict_windows(feats(esc50 / "audio" / r["filename"], "esc", v)) for r in rows]
        st = alarm_stats(probs, [0] * len(rows), thr)
        per_cat = defaultdict(int)
        for p, r in zip(probs, rows):
            if smooth_alarms(p, thr, K, N).any():
                per_cat[r["category"]] += 1
        st["clips_with_alarm"] = sum(per_cat.values())
        st["worst_categories (clips alarmed of 40)"] = dict(sorted(per_cat.items(), key=lambda kv: -kv[1])[:8])
        out[f"v{v}_esc50_at_blocks_threshold"] = st
        print(f"v{v} ESC-50", json.dumps(st), flush=True)
        if v == 2:
            model.save(ROOT / "models" / "acoustic_halmstad_v2.pkl")
    (ROOT / "docs" / "results" / "acoustic_v2.json").write_text(json.dumps(out, indent=2))


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
