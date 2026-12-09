"""Build a YOLO dataset from the Halmstad visible-light videos (CC0).

Split is by VIDEO (not by frame) so test videos are never seen in training:
per class, 60% train / 15% val / 25% test, fixed seed. Classes: drone, airplane,
bird, helicopter. The three non-drone classes are trained explicitly so the model
learns the confusers instead of calling everything in the sky a drone.

Usage: python scripts/build_vision_dataset.py HALMSTAD_DIR OUT_DIR
"""
from __future__ import annotations

import json
import random
import sys
from pathlib import Path

import cv2
from mcos_decoder import load_groundtruth

CLASSES = ["drone", "airplane", "bird", "helicopter"]
TRAIN_STRIDE = 30  # 1 frame per second
EVAL_STRIDE = 15


def split_videos(vdir: Path, seed: int = 0) -> dict[str, list[str]]:
    rng = random.Random(seed)
    out = {"train": [], "val": [], "test": []}
    for cls in CLASSES:
        vids = sorted(p.stem for p in vdir.glob(f"V_{cls.upper()}_*.mp4"))
        rng.shuffle(vids)
        n = len(vids)
        n_tr, n_va = round(n * 0.60), round(n * 0.15)
        out["train"] += vids[:n_tr]
        out["val"] += vids[n_tr:n_tr + n_va]
        out["test"] += vids[n_tr + n_va:]
    return out


def video_class(stem: str) -> int:
    return CLASSES.index(stem.split("_")[1].lower())


def export(vdir: Path, out: Path, split: str, vids: list[str], stride: int) -> int:
    (out / "images" / split).mkdir(parents=True, exist_ok=True)
    (out / "labels" / split).mkdir(parents=True, exist_ok=True)
    count = 0
    for stem in vids:
        boxes = load_groundtruth(str(vdir / f"{stem}_LABELS.mat"))
        cap = cv2.VideoCapture(str(vdir / f"{stem}.mp4"))
        cls = video_class(stem)
        i = 0
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            if i % stride == 0 and i < len(boxes):
                h, w = frame.shape[:2]
                name = f"{stem}_{i:05d}"
                cv2.imwrite(str(out / "images" / split / f"{name}.jpg"), frame, [cv2.IMWRITE_JPEG_QUALITY, 92])
                lines = []
                b = boxes[i]
                if b is not None:
                    x, y, bw, bh = b
                    x -= 1  # MATLAB 1-based
                    y -= 1
                    cx, cy = (x + bw / 2) / w, (y + bh / 2) / h
                    lines.append(f"{cls} {cx:.6f} {cy:.6f} {bw / w:.6f} {bh / h:.6f}")
                (out / "labels" / split / f"{name}.txt").write_text("\n".join(lines))
                count += 1
            i += 1
    return count


def main(halmstad: Path, out: Path):
    vdir = halmstad / "Data" / "Video_V"
    splits = split_videos(vdir)
    out.mkdir(parents=True, exist_ok=True)
    (out / "splits.json").write_text(json.dumps(splits, indent=1))
    counts = {
        "train": export(vdir, out, "train", splits["train"], TRAIN_STRIDE),
        "val": export(vdir, out, "val", splits["val"], EVAL_STRIDE),
        "test": export(vdir, out, "test", splits["test"], EVAL_STRIDE),
    }
    (out / "halmstad.yaml").write_text(
        f"path: {out.resolve()}\ntrain: images/train\nval: images/val\ntest: images/test\n"
        f"names:\n" + "".join(f"  {i}: {c}\n" for i, c in enumerate(CLASSES)))
    print({k: len(v) for k, v in splits.items()}, counts)


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
