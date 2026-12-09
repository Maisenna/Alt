"""Train and evaluate the acoustic detector.

Protocol (fixed before looking at test results):
  1. Halmstad audio (CC0): 30 drone, 30 helicopter, 30 background clips of 10 s.
     5-fold cross-validation grouped by clip -> out-of-fold window probabilities.
  2. Operating point chosen ONLY from out-of-fold results: lowest window threshold
     with window false-positive rate <= TARGET_FPR, alarm rule K of N windows.
  3. Final model trained on all Halmstad clips, then run on ESC-50 (CC BY-NC,
     evaluation only, never used for training): 2000 everyday sounds incl. helicopter,
     airplane, engine, chainsaw, vacuum cleaner, insects. None of them is a drone,
     so every alarm is a false alarm. Report false alarms per hour and per category.

Usage: python scripts/eval_acoustic.py HALMSTAD_DIR ESC50_DIR
"""
from __future__ import annotations

import csv
import json
import sys
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import StratifiedKFold

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from dronedetect.acoustic.detector import AcousticModel, InputGate, make_model, smooth_alarms  # noqa: E402
import warnings  # noqa: E402
warnings.filterwarnings("ignore", category=FutureWarning)
from dronedetect.acoustic.features import HOP_S, load_mono, window_features  # noqa: E402

TARGET_FPR = 0.02
K, N = 3, 4
CACHE = ROOT / "data" / "cache"


def feats_cached(path: Path, tag: str) -> np.ndarray:
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / f"{tag}_{path.stem}.npy"
    if f.exists():
        return np.load(f)
    x = window_features(load_mono(str(path)))
    np.save(f, x)
    return x


def alarm_stats(probs_by_clip, labels, thr):
    onsets_neg, neg_seconds, ttfa, detected = 0, 0.0, [], 0
    win_tp = win_pos = 0
    for p, lab in zip(probs_by_clip, labels):
        al = smooth_alarms(p, thr, K, N)
        if lab == 1:
            win_pos += len(al)
            win_tp += int(al.sum())
            if al.any():
                detected += 1
                ttfa.append(1.0 + HOP_S * int(np.argmax(al)))  # window end time
        else:
            onsets_neg += int(((al[1:] == 1) & (al[:-1] == 0)).sum() + al[0])
            neg_seconds += 1.0 + HOP_S * (len(al) - 1)
    n_pos = sum(labels)
    return {
        "drone_clips_detected": f"{detected}/{n_pos}",
        "drone_window_alarm_rate": win_tp / max(1, win_pos),
        "median_time_to_first_alarm_s": float(np.median(ttfa)) if ttfa else None,
        "false_alarms": onsets_neg,
        "negative_hours": neg_seconds / 3600,
        "false_alarms_per_hour": onsets_neg / (neg_seconds / 3600) if neg_seconds else None,
    }


def main(halmstad: Path, esc50: Path):
    clips = sorted((halmstad / "Data" / "Audio").glob("*.wav"))
    labels = np.array([1 if c.name.startswith("DRONE") else 0 for c in clips])
    groups_label = [c.name.split("_")[0] for c in clips]
    X = [feats_cached(c, "halm") for c in clips]
    results = {"protocol": {"target_window_fpr": TARGET_FPR, "k_of_n": [K, N], "folds": 5}}

    for kind, gated in (("logreg", False), ("hgb", False), ("hgb", True)):
        oof = [None] * len(clips)
        skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=0)
        for tr, te in skf.split(np.zeros(len(clips)), groups_label):
            Xtr = np.concatenate([X[i] for i in tr])
            ytr = np.concatenate([[labels[i]] * len(X[i]) for i in tr])
            mdl = AcousticModel(make_model(kind).fit(Xtr, ytr), 0.5, K, N,
                                gate=InputGate(Xtr) if gated else None)
            for i in te:
                oof[i] = mdl.predict_windows(X[i])
        wp = np.concatenate(oof)
        wy = np.concatenate([[labels[i]] * len(X[i]) for i in range(len(clips))])
        neg = np.sort(wp[wy == 0])
        thr = float(neg[int(np.ceil((1 - TARGET_FPR) * len(neg))) - 1]) + 1e-6
        thr = max(thr, 0.5)
        r = {"window_auc": float(roc_auc_score(wy, wp)), "threshold": thr,
             "window_pd": float((wp[wy == 1] >= thr).mean()), "window_pfa": float((wp[wy == 0] >= thr).mean())}
        r.update(alarm_stats(oof, labels, thr))
        # false alarms split by negative class
        by_cls = Counter()
        for p, c in zip(oof, clips):
            if not c.name.startswith("DRONE") and smooth_alarms(p, thr, K, N).any():
                by_cls[c.name.split("_")[0]] += 1
        r["negative_clips_with_alarm"] = dict(by_cls)
        name = f"halmstad_cv_{kind}" + ("_gated" if gated else "")
        results[name] = r
        print(name, json.dumps(r, indent=1))

    rows = list(csv.DictReader(open(esc50 / "meta" / "esc50.csv")))
    Xesc = [feats_cached(esc50 / "audio" / row["filename"], "esc") for row in rows]
    cats = [row["category"] for row in rows]
    Xall = np.concatenate(X)
    yall = np.concatenate([[labels[i]] * len(X[i]) for i in range(len(clips))])
    for gated in (False, True):
        name = "hgb_gated" if gated else "hgb"
        thr = results[f"halmstad_cv_{name}"]["threshold"]
        model = AcousticModel(make_model("hgb").fit(Xall, yall), thr, K, N,
                              meta={"trained_on": "Halmstad audio (CC0), 90 clips", "kind": name},
                              gate=InputGate(Xall) if gated else None)
        probs = [model.predict_windows(x) for x in Xesc]
        st = alarm_stats(probs, [0] * len(rows), thr)
        per_cat = defaultdict(int)
        for p, c in zip(probs, cats):
            if smooth_alarms(p, thr, K, N).any():
                per_cat[c] += 1
        st["clips_with_alarm"] = sum(per_cat.values())
        st["clips_total"] = len(rows)
        st["worst_categories (clips alarmed of 40)"] = dict(sorted(per_cat.items(), key=lambda kv: -kv[1])[:10])
        for c in ("helicopter", "airplane", "engine", "chainsaw", "vacuum_cleaner", "insects", "train"):
            st.setdefault("confusers (clips alarmed of 40)", {})[c] = per_cat.get(c, 0)
        results[f"esc50_false_alarms_{name}"] = st
        print("ESC-50", name, json.dumps(st, indent=1))
        if gated:
            (ROOT / "models").mkdir(exist_ok=True)
            model.save(ROOT / "models" / "acoustic_halmstad.pkl")

    out = ROOT / "docs" / "results"
    out.mkdir(parents=True, exist_ok=True)
    (out / "acoustic.json").write_text(json.dumps(results, indent=2))


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
