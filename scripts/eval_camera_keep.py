"""Camera: does keeping weak boxes on an already confirmed track get more drones to ALERT?

PROTOCOL (written before running; do not change after the test numbers are seen)

Problem: in docs/results/end_to_end.json only 16 of 29 held-out drone videos reach ALERT.
ALERT needs a camera track sustained for 3 s with >= 60 % of frames hit; small drones flicker
below the confidence threshold and break that.

Change under test: CameraNode(keep_track_conf=...). Once a ByteTrack id has produced a box
at >= drone_conf (0.30, chosen on validation earlier and not changed here), later boxes on the
same id are kept down to keep_track_conf. The tracker runs with conf 0.10 so weak boxes reach
its second association stage.

Data: Halmstad drone-detection dataset videos, the same val (43) and test (71) videos as
end_to_end.json (data/halmstad_yolo/splits.json). Detector: data/runs/halmstad/weights/best.pt,
5 Hz (every 6th frame). Each video is one episode through a fresh fusion engine (as part B of
eval_end_to_end.py). Detector boxes are computed once per video and replayed for every variant.

Variants: imgsz 640 x keep_track_conf in {off, 0.10, 0.15, 0.20}. (Amended before any
result was printed: imgsz 960 was dropped because CPU inference would have taken about three
more hours in this build environment.)
Selection on VAL only: most drone videos reaching ALERT, subject to no more non-drone videos
with a false ALERT than the baseline (imgsz 640, off) on val; ties go to the stricter setting
(off before any keep value, then higher keep_track_conf, then the smaller imgsz).
Test: all variants are reported, but the claim is about the val-chosen one only.
Pass: the chosen variant brings more test drone videos to ALERT than the baseline, with no more
test non-drone videos with a false ALERT. False WARNING videos and ALERT latency are reported.
Output: docs/results/camera_keep.json (end_to_end.json is not changed).

Usage: python scripts/eval_camera_keep.py WEIGHTS HALMSTAD_YOLO_DIR HALMSTAD_DIR
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from dronedetect.fusion.engine import FusionEngine  # noqa: E402
from dronedetect.vision.detector import Box, CameraNode, UltralyticsBackend, iter_video  # noqa: E402
from scripts.eval_end_to_end import CAM, FPS, SITE, STRIDE, first_level_time  # noqa: E402

DRONE_CONF = 0.30
TRACK_CONF = 0.10
IMGSZ = [640]
KEEP = [None, 0.10, 0.15, 0.20]
CACHE = ROOT / "data" / "cache"


class Replay:
    def __init__(self, frames):
        self.frames, self.i = frames, 0

    def reset(self):
        self.i = 0

    def detect(self, frame):
        boxes = [Box(**b) for b in self.frames[self.i]["boxes"]]
        self.i += 1
        return boxes


def boxes_for(weights, video, imgsz):
    be = UltralyticsBackend(weights, conf=TRACK_CONF, imgsz=imgsz)
    be.reset()
    out = []
    for i, frame in iter_video(str(video), STRIDE):
        out.append({"t": i / FPS, "h": frame.shape[0], "w": frame.shape[1],
                    "boxes": [b.__dict__ for b in be.detect(frame)]})
    return out


def episode(frames, keep):
    node = CameraNode(Replay(frames), CAM.sensor_id, CAM.heading_deg, CAM.fov_deg,
                      drone_conf=DRONE_CONF, keep_track_conf=keep)
    eng, events = FusionEngine(SITE), []
    for f in frames:
        for d in node.process(np.zeros((f["h"], f["w"], 1), dtype=np.uint8), f["t"]):
            events += eng.ingest(d)
            events += eng.tick(d.t)
    return first_level_time(events, "WARNING"), first_level_time(events, "ALERT")


def summarise(eps):
    drone = [e for e in eps if e["cls"] == "drone"]
    neg = [e for e in eps if e["cls"] != "drone"]
    lat = [e["t_alert"] - e["first_visible_s"] for e in drone if e["t_alert"] is not None]
    return {"drone_videos": len(drone), "drone_reached_alert": sum(e["t_alert"] is not None for e in drone),
            "drone_reached_warning": sum(e["t_warning"] is not None for e in drone),
            "alert_latency_s_median": round(float(np.median(lat)), 2) if lat else None,
            "alert_latency_s_p90": round(float(np.percentile(lat, 90)), 2) if lat else None,
            "non_drone_videos": len(neg),
            "false_alert_videos": sum(e["t_alert"] is not None for e in neg),
            "false_warning_videos": sum(e["t_warning"] is not None for e in neg)}


def main():
    from mcos_decoder import load_groundtruth
    weights, yolo_dir, halm = sys.argv[1], Path(sys.argv[2]), Path(sys.argv[3])
    splits = json.loads((yolo_dir / "splits.json").read_text())
    vdir = halm / "Data" / "Video_V"
    res = {"protocol": __doc__.split("Usage")[0].strip(), "weights": weights, "variants": {}}
    for split in ("val", "test"):
        for imgsz in IMGSZ:
            cache = CACHE / f"cam_boxes_{split}_{imgsz}.json"
            allb = json.loads(cache.read_text()) if cache.exists() else {}
            for stem in splits[split]:
                if stem not in allb:
                    allb[stem] = boxes_for(weights, vdir / f"{stem}.mp4", imgsz)
                    cache.write_text(json.dumps(allb))
                    print(split, imgsz, stem, len(allb[stem]), flush=True)
            for keep in KEEP:
                eps = []
                for stem in splits[split]:
                    gt = load_groundtruth(str(vdir / f"{stem}_LABELS.mat"))
                    tw, ta = episode(allb[stem], keep)
                    eps.append({"cls": stem.split("_")[1].lower(), "t_warning": tw, "t_alert": ta,
                                "first_visible_s": next((i for i, b in enumerate(gt) if b is not None), 0) / FPS})
                key = f"imgsz{imgsz}_keep{keep if keep is not None else 'off'}"
                res["variants"].setdefault(key, {})[split] = summarise(eps)
                print(split, key, res["variants"][key][split], flush=True)
    base = res["variants"]["imgsz640_keepoff"]["val"]
    ok = {k: v for k, v in res["variants"].items() if v["val"]["false_alert_videos"] <= base["false_alert_videos"]}

    def order(k):
        imgsz = int(k.split("_")[0][5:])
        keep = k.split("keep")[1]
        return (ok[k]["val"]["drone_reached_alert"], 1.0 if keep == "off" else float(keep), -imgsz)

    chosen = max(ok, key=order)
    t, b = res["variants"][chosen]["test"], res["variants"]["imgsz640_keepoff"]["test"]
    res["chosen_on_val"] = chosen
    res["pass"] = bool(t["drone_reached_alert"] > b["drone_reached_alert"] and t["false_alert_videos"] <= b["false_alert_videos"])
    (ROOT / "docs" / "results" / "camera_keep.json").write_text(json.dumps(res, indent=1))
    print("chosen", chosen, "pass", res["pass"], flush=True)


if __name__ == "__main__":
    main()
