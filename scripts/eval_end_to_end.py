"""End-to-end evaluation: real detector outputs -> fusion -> alert levels.

Part A  cooperative (Remote ID): simulated flights, frames encoded with our codec
        (verified byte-for-byte against opendroneid-core-c), parsed and fused exactly
        like live data. Measures time from zone entry to ALERT, with and without
        30 % frame loss.
Part B  camera: the trained detector runs at 5 Hz on every HELD-OUT test video; each
        video is one episode through a fresh fusion engine. Drone videos -> how many
        reach ALERT and how fast; bird/airplane/helicopter videos -> false WARNING/ALERT.
        Also frame-level precision/recall/F1 at conf 0.5, IoU 0.5 (the definition used
        by Svanström et al. 2020, so numbers are comparable).
Part C  drone-free stream: the acoustic model on all of ESC-50 (2.8 h, no drones) and
        the camera on the held-out non-drone videos, overlaid on one timeline and fused.

Requirements (derived, not from literature; see docs/RESULTS.md):
  A: ALERT <= 2 s after zone entry with no frame loss; <= 4 s (95th pct) with 30 % loss.
  C: zero ALERTs over the drone-free stream.

Part B also picks the camera's drone confidence threshold on the VALIDATION split (best drone
F1) and reports test results both at that threshold and at the fixed 0.5. The video-level
episodes use the validation threshold.

Usage: python scripts/eval_end_to_end.py [A] [B WEIGHTS HALMSTAD_YOLO_DIR HALMSTAD_DIR [--imgsz N]] [C ESC50_DIR]
"""
from __future__ import annotations

import csv
import json
import random
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from dronedetect.core import Detection  # noqa: E402
from dronedetect.fusion.engine import FusionEngine  # noqa: E402
from dronedetect.fusion.site import SiteConfig  # noqa: E402
from dronedetect.remoteid.tracker import RemoteIdTracker  # noqa: E402
from dronedetect.remoteid.transports import parse_wifi_frame  # noqa: E402
from dronedetect.replay.simulate import (cooperative_frames, first_time_in_zone,  # noqa: E402
                                         first_time_within, straight_path)

SITE = SiteConfig.load(ROOT / "config" / "demo_site.json")
OUT = ROOT / "docs" / "results"
CAM = next(s for s in SITE.sensors if s.sensor_type == "vision")
MIC = next(s for s in SITE.sensors if s.sensor_type == "acoustic")
FPS = 30
STRIDE = 6  # 5 Hz


def first_level_time(events, level):
    ts = [e.t for e in events if e.kind == "alert" and e.level == level]
    return min(ts) if ts else None


# ---------------- Part A ----------------
def part_a():
    rng = random.Random(0)
    res = {}
    for loss in (0.0, 0.3):
        lat_alert, lat_warn, missed = [], [], 0
        for bearing in range(0, 360, 45):
            for speed in (5.0, 15.0, 25.0):
                pts = straight_path(SITE, bearing, 2500, 500, speed, 1.0)
                frames = cooperative_frames(pts, f"SIM{bearing:03d}{int(speed):02d}", bytes(6), (59.94, 10.72),
                                            speed=speed, heading=bearing + 180)
                eng, trk, events = FusionEngine(SITE), RemoteIdTracker("rid-north"), []
                for t, h in frames:
                    if rng.random() < loss:
                        continue
                    for d in trk.update(parse_wifi_frame(bytes.fromhex(h)), t):
                        events += eng.ingest(d)
                    events += eng.tick(t)
                t_zone, t_rad = first_time_in_zone(SITE, pts), first_time_within(pts, SITE.warning_radius_m)
                ta, tw = first_level_time(events, "ALERT"), first_level_time(events, "WARNING")
                if ta is None:
                    missed += 1
                else:
                    lat_alert.append(ta - t_zone)
                if tw is not None:
                    lat_warn.append(tw - t_rad)
        a = np.array(lat_alert)
        res[f"loss_{int(loss * 100)}pct"] = {
            "flights": 24, "missed_alerts": missed,
            "alert_latency_s": {"max": float(a.max()), "p95": float(np.percentile(a, 95)), "median": float(np.median(a)),
                                "min": float(a.min())},
            "warning_latency_s_max": float(max(lat_warn)),
            "pass": bool(missed == 0 and (a.max() <= 2.0 if loss == 0 else np.percentile(a, 95) <= 4.0)),
        }
    return res


# ---------------- Part B ----------------
def iou(a, b):
    ix = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    return inter / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter + 1e-9)


def frame_predictions(weights, yolo_dir, split, imgsz=640, min_conf=0.05):
    """Run the detector once on every frame of a split at a low threshold.
    Returns [(ground_truths, predictions)] per frame; boxes in pixels."""
    from ultralytics import YOLO
    from dronedetect.vision.detector import CLASSES
    model = YOLO(weights)
    imgs = sorted((Path(yolo_dir) / "images" / split).glob("*.jpg"))
    out = []
    for i in range(0, len(imgs), 32):
        batch = imgs[i:i + 32]
        for img, r in zip(batch, model.predict([str(p) for p in batch], conf=min_conf, imgsz=imgsz, verbose=False)):
            h, w = r.orig_shape
            gts = []
            for line in (Path(yolo_dir) / "labels" / split / (img.stem + ".txt")).read_text().split("\n"):
                if line.strip():
                    c, cx, cy, bw, bh = map(float, line.split())
                    gts.append((CLASSES[int(c)], [(cx - bw / 2) * w, (cy - bh / 2) * h, (cx + bw / 2) * w, (cy + bh / 2) * h]))
            preds = [(r.names[k], cf, box) for box, cf, k in
                     zip(r.boxes.xyxy.tolist(), r.boxes.conf.tolist(), r.boxes.cls.int().tolist())]
            out.append((gts, sorted(preds, key=lambda x: -x[1])))
    return out


def frame_metrics_at(frames, conf):
    """Per-class precision/recall/F1 at a confidence threshold, IoU >= 0.5, greedy by confidence."""
    from dronedetect.vision.detector import CLASSES
    tp = dict.fromkeys(CLASSES, 0)
    fp = dict.fromkeys(CLASSES, 0)
    fn = dict.fromkeys(CLASSES, 0)
    for gts, preds in frames:
        used = set()
        for cls, cf, box in preds:
            if cf < conf:
                continue
            match = next((j for j, (gc, gb) in enumerate(gts) if j not in used and gc == cls and iou(box, gb) >= 0.5), None)
            if match is None:
                fp[cls] += 1
            else:
                used.add(match)
                tp[cls] += 1
        for j, (gc, _) in enumerate(gts):
            if j not in used:
                fn[gc] += 1
    out = {}
    for c in CLASSES:
        p = tp[c] / max(1, tp[c] + fp[c])
        r = tp[c] / max(1, tp[c] + fn[c])
        out[c] = {"precision": p, "recall": r, "f1": 2 * p * r / max(1e-9, p + r), "tp": tp[c], "fp": fp[c], "fn": fn[c]}
    out["average_f1"] = float(np.mean([out[c]["f1"] for c in CLASSES]))
    out["frames"] = len(frames)
    return out


def select_threshold(val_frames):
    """Drone confidence threshold with the best drone F1 on the VALIDATION split (never the test split)."""
    grid = [round(x, 2) for x in np.arange(0.05, 0.91, 0.05)]
    f1s = {c: frame_metrics_at(val_frames, c)["drone"]["f1"] for c in grid}
    best = max(grid, key=lambda c: (f1s[c], c))
    return best, f1s


def camera_episode_detections(node, video, n_frames=None):
    from dronedetect.vision.detector import iter_video
    node.backend.reset()
    dets = []
    for i, frame in iter_video(str(video), STRIDE):
        dets += node.process(frame, i / FPS)
    return dets


def part_b(weights, yolo_dir, halmstad, imgsz=640):
    from mcos_decoder import load_groundtruth
    from dronedetect.vision.detector import CameraNode, UltralyticsBackend
    splits = json.loads((Path(yolo_dir) / "splits.json").read_text())
    vdir = Path(halmstad) / "Data" / "Video_V"
    thr, val_f1 = select_threshold(frame_predictions(weights, yolo_dir, "val", imgsz))
    test_frames = frame_predictions(weights, yolo_dir, "test", imgsz)
    node = CameraNode(UltralyticsBackend(weights, conf=min(0.25, thr), imgsz=imgsz), CAM.sensor_id,
                      CAM.heading_deg, CAM.fov_deg, drone_conf=thr)
    episodes = {}
    for stem in splits["test"]:
        dets = camera_episode_detections(node, vdir / f"{stem}.mp4")
        eng, events = FusionEngine(SITE), []
        for d in dets:
            events += eng.ingest(d)
            events += eng.tick(d.t)
        boxes = load_groundtruth(str(vdir / f"{stem}_LABELS.mat"))
        first_vis = next((i for i, b in enumerate(boxes) if b is not None), 0) / FPS
        n = len(boxes) / FPS
        episodes[stem] = {"cls": stem.split("_")[1].lower(), "seconds": n, "first_visible_s": first_vis,
                          "t_warning": first_level_time(events, "WARNING"), "t_alert": first_level_time(events, "ALERT"),
                          "n_alert_events": sum(1 for e in events if e.kind == "alert" and e.level == "ALERT"),
                          "dets": [d.to_dict() for d in dets]}
    res = {"weights": str(weights), "imgsz": imgsz,
           "frame_level_conf0.5_iou0.5": frame_metrics_at(test_frames, 0.5),
           "threshold_from_val": {"drone_conf": thr, "val_drone_f1_by_conf": val_f1},
           "frame_level_valthr_iou0.5": frame_metrics_at(test_frames, thr)}
    drone = [e for e in episodes.values() if e["cls"] == "drone"]
    lat = [e["t_alert"] - e["first_visible_s"] for e in drone if e["t_alert"] is not None]
    res["drone_videos"] = {
        "n": len(drone), "reached_alert": sum(e["t_alert"] is not None for e in drone),
        "reached_warning": sum(e["t_warning"] is not None for e in drone),
        "alert_latency_s": {"median": float(np.median(lat)), "p90": float(np.percentile(lat, 90)), "max": float(max(lat))} if lat else None,
    }
    for cls in ("bird", "airplane", "helicopter"):
        eps = [e for e in episodes.values() if e["cls"] == cls]
        res[f"{cls}_videos"] = {"n": len(eps), "seconds": sum(e["seconds"] for e in eps),
                                "false_warning_videos": sum(e["t_warning"] is not None for e in eps),
                                "false_alert_videos": sum(e["t_alert"] is not None for e in eps)}
    neg = [e for e in episodes.values() if e["cls"] != "drone"]
    hours = sum(e["seconds"] for e in neg) / 3600
    res["non_drone_footage"] = {"hours": hours, "false_alert_episodes": sum(e["n_alert_events"] for e in neg),
                                "false_alerts_per_hour": sum(e["n_alert_events"] for e in neg) / hours}
    (OUT / "vision_episodes.json").write_text(json.dumps(episodes))
    return res


# ---------------- Part C ----------------
def part_c(esc50):
    from dronedetect.acoustic.detector import AcousticModel, smooth_alarms
    from dronedetect.acoustic.features import HOP_S
    model = AcousticModel.load(ROOT / "models" / "acoustic_halmstad.pkl")
    rows = list(csv.DictReader(open(Path(esc50) / "meta" / "esc50.csv")))
    rng = random.Random(1)
    rng.shuffle(rows)
    dets, t = [], 0.0
    for row in rows:
        x = np.load(ROOT / "data" / "cache" / f"esc_{row['filename'][:-4]}.npy")
        p = model.predict_windows(x)
        al = smooth_alarms(p, model.threshold, model.k, model.n)
        for i, a in enumerate(al):
            if a:
                dets.append(Detection(MIC.sensor_id, "acoustic", t=t + 1.0 + i * HOP_S, confidence=float(p[i]),
                                      extra={"esc_category": row["category"]}))
        t += 5.0
    total = t
    out = {"timeline_hours": total / 3600, "esc50_clips": len(rows),
           "acoustic_only": fuse_stream(sorted(dets, key=lambda d: d.t), total)}
    ep_path = OUT / "vision_episodes.json"
    if ep_path.exists():
        neg_eps = [e for e in json.loads(ep_path.read_text()).values() if e["cls"] != "drone"]
        # Non-drone camera footage placed back to back, repeated to fill the timeline.
        vt, k, vdets = 0.0, 0, []
        while vt < total:
            e = neg_eps[k % len(neg_eps)]
            for d in e["dets"]:
                dd = Detection.from_dict(d)
                dd.t += vt
                vdets.append(dd)
            vt += e["seconds"] + 2.0
            k += 1
        out["camera_footage_unique_hours"] = sum(e["seconds"] for e in neg_eps) / 3600
        out["camera_footage_repeats"] = k / len(neg_eps)
        out["camera_only"] = fuse_stream(sorted(vdets, key=lambda d: d.t), total)
        out["camera_plus_acoustic"] = fuse_stream(sorted(dets + vdets, key=lambda d: d.t), total)
    return out


def fuse_stream(dets, total):
    eng, events = FusionEngine(SITE), []
    for d in dets:
        events += eng.tick(d.t)
        events += eng.ingest(d)
    events += eng.tick(total + 30)
    alerts = [e for e in events if e.kind == "alert"]
    h = total / 3600
    n_w = sum(1 for a in alerts if a.level == "WARNING")
    n_a = sum(1 for a in alerts if a.level == "ALERT")
    return {"input_detections": len(dets), "warnings": n_w, "alerts": n_a,
            "warnings_per_hour": n_w / h, "alerts_per_hour": n_a / h,
            "alert_reasons": sorted({r for a in alerts if a.level == "ALERT" for r in a.reasons}),
            "pass_zero_alerts": n_a == 0}


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / "end_to_end.json"
    results = json.loads(path.read_text()) if path.exists() else {}
    args = sys.argv[1:]
    if "A" in args:
        results["A_cooperative"] = part_a()
    if "B" in args:
        i = args.index("B")
        imgsz = int(args[args.index("--imgsz") + 1]) if "--imgsz" in args else 640
        results["B_camera"] = part_b(args[i + 1], args[i + 2], args[i + 3], imgsz)
    if "C" in args:
        results["C_drone_free_stream"] = part_c(args[args.index("C") + 1])
    path.write_text(json.dumps(results, indent=2))
    print(json.dumps({k: v for k, v in results.items()}, indent=1)[:6000])
