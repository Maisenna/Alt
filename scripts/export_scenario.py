"""Export the stadium match-day scenario for the droned web dashboard.

Every input comes from a real component of this repository, run on real or reference data:

  A  legal hobby flight, Remote ID   frames built with our encoder (byte-identical to
                                       opendroneid-core-c), parsed by our Wi-Fi parser
  B  drone that enters the zone, RID  same path as A
  C  radio-silent drone               camera: the trained detector run on a HELD-OUT Halmstad
                                       drone video; microphone: a Halmstad drone clip, scored
                                       by a model trained WITHOUT that clip
  D  bird                             camera: the trained detector on a HELD-OUT bird video
  E  microphone false alarm           the shipped acoustic model on an ESC-50 clip (no drone),
                                       picked because it raises an alarm, to show what one looks like

The flight paths of A and B and the placement of C, D and E on the timeline are scripted.
The fusion engine then runs exactly as in the server, once per second, and its output
(the same snapshots the dashboard API serves) is written to web/src/content/scenario.json.

Usage: python scripts/export_scenario.py WEIGHTS HALMSTAD_YOLO_DIR HALMSTAD_DIR ESC50_DIR
"""
from __future__ import annotations

import csv
import json
import math
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from dronedetect.acoustic.detector import AcousticModel, InputGate, make_model, smooth_alarms  # noqa: E402
from dronedetect.acoustic.features import HOP_S, WIN_S  # noqa: E402
from dronedetect.core import Detection  # noqa: E402
from dronedetect.fusion.engine import FusionEngine  # noqa: E402
from dronedetect.fusion.geo import LocalFrame  # noqa: E402
from dronedetect.fusion.site import SiteConfig  # noqa: E402
from dronedetect.remoteid.tracker import RemoteIdTracker  # noqa: E402
from dronedetect.remoteid.transports import parse_wifi_frame  # noqa: E402
from dronedetect.replay.simulate import FlightPoint, cooperative_frames  # noqa: E402

SITE = SiteConfig.load(ROOT / "config" / "demo_site.json")
FR = LocalFrame(SITE.lat, SITE.lon)
OUT = ROOT / "web" / "src" / "content" / "scenario.json"
DURATION = 300
CAM = next(s for s in SITE.sensors if s.sensor_type == "vision")
MIC = next(s for s in SITE.sensors if s.sensor_type == "acoustic")
RID = next(s for s in SITE.sensors if s.sensor_type == "remote_id")

T_C, T_D, T_E = 60.0, 130.0, 250.0  # when contacts C, D and E start


def line(n0, e0, n1, e1, speed, t0):
    """Points every second from (n0, e0) to (n1, e1) at constant speed."""
    d = math.hypot(n1 - n0, e1 - e0)
    pts = []
    for i in range(int(d / speed) + 1):
        f = i * speed / d
        n, e = n0 + f * (n1 - n0), e0 + f * (e1 - e0)
        lat, lon = FR.to_latlon(n, e)
        pts.append(FlightPoint(t0 + i, lat, lon, n, e))
    return pts


def rid_detections():
    a_pts = line(1500, -1800, 1500, 1200, 10.0, 0.0)
    b_dir = math.radians(225)
    b_pts = line(2000 * math.cos(b_dir), 2000 * math.sin(b_dir),
                 -500 * math.cos(b_dir), -500 * math.sin(b_dir), 12.0, 30.0)
    plat_a = FR.to_latlon(1620, -1900)
    plat_b = FR.to_latlon(2050 * math.cos(b_dir) + 40, 2050 * math.sin(b_dir) - 30)
    frames = (
        [(t, h, "A") for t, h in cooperative_frames(a_pts, "1581F5FJD239C00DEMO1", bytes.fromhex("60601f000001"),
                                                     plat_a, alt_m=90, speed=10, heading=90,
                                                     operator_id="NORDEMO000000001")]
        + [(t, h, "B") for t, h in cooperative_frames(b_pts, "1581F6Z9C24BL00DEMO2", bytes.fromhex("60601f000002"),
                                                       plat_b, alt_m=70, speed=12, heading=45,
                                                       operator_id="NORDEMO000000002")]
    )
    frames.sort(key=lambda x: x[0])
    trk, dets = RemoteIdTracker(RID.sensor_id), []
    for t, h, _ in frames:
        dets += trk.update(parse_wifi_frame(bytes.fromhex(h)), t)
    return dets, {"A": a_pts, "B": b_pts}


def first_video(splits, cls, vdir, min_visible_s):
    from mcos_decoder import load_groundtruth
    for stem in sorted(s for s in splits["test"] if s.split("_")[1].lower() == cls):
        boxes = load_groundtruth(str(vdir / f"{stem}_LABELS.mat"))
        if sum(b is not None for b in boxes) / 30 >= min_visible_s:
            return stem
    raise SystemExit(f"no held-out {cls} video with {min_visible_s} s visible")


def camera_detections(weights, yolo_dir, halmstad):
    from dronedetect.vision.detector import CameraNode, UltralyticsBackend, iter_video
    splits = json.loads((Path(yolo_dir) / "splits.json").read_text())
    vdir = Path(halmstad) / "Data" / "Video_V"
    node = CameraNode(UltralyticsBackend(weights, conf=0.25), CAM.sensor_id, CAM.heading_deg, CAM.fov_deg)
    out, used = [], {}
    for key, cls, t0 in (("C", "drone", T_C), ("D", "bird", T_D)):
        stem = first_video(splits, cls, vdir, 8.0)
        node.backend.reset()
        n = 0
        for i, frame in iter_video(str(vdir / f"{stem}.mp4"), 6):
            out += node.process(frame, t0 + i / 30)
            n = i
        used[key] = {"video": f"{stem}.mp4", "seconds": round((n + 1) / 30, 1),
                     "camera_detections": sum(1 for d in out if t0 <= d.t <= t0 + (n + 1) / 30)}
    return out, used


def mic_detections(halmstad, esc50):
    cache = ROOT / "data" / "cache"
    clips = sorted((Path(halmstad) / "Data" / "Audio").glob("*.wav"))
    held = next(c for c in clips if c.name.startswith("DRONE"))
    shipped = AcousticModel.load(ROOT / "models" / "acoustic_halmstad.pkl")
    train = [c for c in clips if c != held]
    Xtr = np.concatenate([np.load(cache / f"halm_{c.stem}.npy") for c in train])
    ytr = np.concatenate([[int(c.name.startswith("DRONE"))] * len(np.load(cache / f"halm_{c.stem}.npy")) for c in train])
    held_model = AcousticModel(make_model("hgb").fit(Xtr, ytr), shipped.threshold, shipped.k, shipped.n,
                               gate=InputGate(Xtr))
    dets = []

    def add(model, x, t0, tag):
        p = model.predict_windows(x)
        for i, a in enumerate(smooth_alarms(p, model.threshold, model.k, model.n)):
            if a:
                dets.append(Detection(MIC.sensor_id, "acoustic", t=t0 + WIN_S + i * HOP_S,
                                      confidence=float(p[i]), extra={"source": tag}))

    add(held_model, np.load(cache / f"halm_{held.stem}.npy"), T_C + 1.0, held.name)
    n_c = len(dets)
    rows = sorted(csv.DictReader(open(Path(esc50) / "meta" / "esc50.csv")), key=lambda r: r["filename"])
    for row in rows:
        x = np.load(cache / f"esc_{row['filename'][:-4]}.npy")
        if smooth_alarms(shipped.predict_windows(x), shipped.threshold, shipped.k, shipped.n).any():
            add(shipped, x, T_E, row["filename"])
            esc = row
            break
    return dets, {"C": {"clip": held.name, "held_out": True, "alarm_windows": n_c},
                  "E": {"clip": esc["filename"], "category": esc["category"], "alarm_windows": len(dets) - n_c}}


def ne(lat, lon):
    n, e = FR.to_ne(lat, lon)
    return [round(n, 1), round(e, 1)]


def compact(s):
    p = s["position"]
    pilot = s["pilot"]
    return {
        "id": s["id"], "level": s["level"], "reasons": s["reasons"], "drone_id": s["drone_id"],
        "model": s["model"], "sensors": s["sensors"], "operator_id": s["operator_id"], "emergency": s["emergency"],
        "pos": ne(p["lat"], p["lon"]) if p else None,
        "alt_m": round(p["alt_m"], 1) if p and p["alt_m"] is not None else None,
        "speed_ms": round(p["speed_ms"], 1) if p else None,
        "pilot": {"pos": ne(pilot["lat"], pilot["lon"]), "precision_m": pilot["precision_m"]} if pilot else None,
        "bearings": [{"sensor_id": k, "deg": round(v["deg"], 1)} for k, v in s["bearings"].items()],
    }


def main(weights, yolo_dir, halmstad, esc50):
    rid, paths = rid_detections()
    cam, cam_used = camera_detections(weights, yolo_dir, halmstad)
    mic, mic_used = mic_detections(halmstad, esc50)
    dets = sorted(rid + cam + mic, key=lambda d: d.t)
    eng, frames, events, k = FusionEngine(SITE), [], [], 0
    for s in range(DURATION + 1):
        while k < len(dets) and dets[k].t <= s:
            events += eng.ingest(dets[k])
            k += 1
        events += eng.tick(float(s))
        frames.append({"t": s, "tracks": [compact(x) for x in eng.snapshots(float(s))]})
    alerts = [{"t": round(e.t, 2), "track_id": e.track_id, "level": e.level, "reasons": e.reasons}
              for e in events if e.kind == "alert"]
    zone = [ne(la, lo) for la, lo in SITE.protected_zone]
    sensors = [{"id": x.sensor_id, "type": x.sensor_type, "pos": ne(x.lat, x.lon), "heading_deg": x.heading_deg,
                "fov_deg": x.fov_deg} for x in SITE.sensors]
    doc = {
        "version": 1,
        "generated_by": "scripts/export_scenario.py",
        "site": {"name": "Eksempelstadion", "warning_radius_m": SITE.warning_radius_m,
                 "pilot_precision_m": SITE.pilot_precision_m_default, "zone": zone, "sensors": sensors},
        "duration_s": DURATION,
        "contacts": {
            "A": {"kind": "remote_id", "start_s": 0, "speed_ms": 10, "closest_m": 1500},
            "B": {"kind": "remote_id", "start_s": 30, "speed_ms": 12, "from_bearing_deg": 225,
                  "enters_zone_s": next((p.t for p in paths["B"] if _in_zone(p)), None)},
            "C": {"kind": "camera+mic", "start_s": T_C, "camera": cam_used["C"], "mic": mic_used["C"]},
            "D": {"kind": "camera", "start_s": T_D, "camera": cam_used["D"]},
            "E": {"kind": "mic", "start_s": T_E, "mic": mic_used["E"]},
        },
        "alerts": alerts,
        "frames": frames,
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")))
    print(json.dumps({k: v for k, v in doc.items() if k not in ("frames",)}, ensure_ascii=False, indent=1))
    print("frames:", len(frames), "bytes:", OUT.stat().st_size)


def _in_zone(p):
    from dronedetect.fusion.geo import point_in_polygon
    return point_in_polygon(p.lat, p.lon, SITE.protected_zone)


if __name__ == "__main__":
    main(*sys.argv[1:5])
