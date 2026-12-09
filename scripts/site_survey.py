"""Measure false alarms on a site's own drone-free recordings.

Usage:
  python scripts/site_survey.py --site config/my_site.json \
      [--audio DIR --mic MIC_SENSOR_ID] [--video DIR --camera CAM_SENSOR_ID --weights W [--imgsz 640] [--drone-conf C]] \
      [--acoustic-model models/acoustic_halmstad.pkl] [--out survey.json]

Only use recordings you know contain no drones. Audio files (wav/flac/ogg/mp3) are played
one after another as one microphone stream; video files (mp4/avi/mkv/mov) one after another
as one camera stream, starting at the same time, and both go through one fusion engine.
The camera runs at about 5 frames per second. Exit code 1 if any ALERT was raised.

The report lists every WARNING and ALERT with the file and offset it came from, so staff can
look at the clip and decide whether the site needs its own training data.
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from dronedetect.fusion.site import SiteConfig  # noqa: E402
from dronedetect.survey import run_stream  # noqa: E402

AUDIO_EXT = {".wav", ".flac", ".ogg", ".mp3"}
VIDEO_EXT = {".mp4", ".avi", ".mkv", ".mov"}


def audio_stream(files, model_path, sensor_id):
    from dronedetect.acoustic.detector import AcousticModel, smooth_alarms
    from dronedetect.acoustic.features import HOP_S, load_mono, window_features
    from dronedetect.core import Detection
    model = AcousticModel.load(model_path)
    dets, t = [], 0.0
    for f in files:
        y = load_mono(str(f))
        dur = len(y) / 16000
        if dur >= 1.0:
            p = model.predict_windows(window_features(y))
            for i, a in enumerate(smooth_alarms(p, model.threshold, model.k, model.n)):
                if a:
                    off = 1.0 + i * HOP_S
                    dets.append(Detection(sensor_id, "acoustic", t=t + off, confidence=float(p[i]),
                                          extra={"source_file": f.name, "offset_s": round(off, 2)}))
        t += dur
    return dets, t


def video_stream(files, weights, imgsz, drone_conf, cam):
    import cv2
    from dronedetect.vision.detector import CameraNode, UltralyticsBackend, iter_video
    node = CameraNode(UltralyticsBackend(weights, conf=min(0.25, drone_conf), imgsz=imgsz), cam.sensor_id,
                      cam.heading_deg or 0.0, cam.fov_deg or 60.0, drone_conf=drone_conf)
    dets, t = [], 0.0
    for f in files:
        cap = cv2.VideoCapture(str(f))
        fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        n = cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0
        cap.release()
        stride = max(1, round(fps / 5))
        node.backend.reset()
        for i, frame in iter_video(str(f), stride):
            for d in node.process(frame, t + i / fps):
                d.extra.update({"source_file": f.name, "offset_s": round(i / fps, 2)})
                dets.append(d)
        t += n / fps + 2.0  # gap so tracks from different clips do not join
    return dets, t


def default_drone_conf():
    p = ROOT / "docs" / "results" / "end_to_end.json"
    try:
        return float(json.loads(p.read_text())["B_camera"]["threshold_from_val"]["drone_conf"])
    except (OSError, KeyError, ValueError):
        return 0.4


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--site", required=True)
    ap.add_argument("--audio")
    ap.add_argument("--mic")
    ap.add_argument("--acoustic-model", default=str(ROOT / "models" / "acoustic_halmstad.pkl"))
    ap.add_argument("--video")
    ap.add_argument("--camera")
    ap.add_argument("--weights")
    ap.add_argument("--imgsz", type=int, default=640)
    ap.add_argument("--drone-conf", type=float)
    ap.add_argument("--out", default="survey.json")
    a = ap.parse_args(argv)
    site = SiteConfig.load(a.site)
    dets, total, streams = [], 0.0, {}
    if a.audio:
        mic = site.sensor(a.mic) if a.mic else next((s for s in site.sensors if s.sensor_type == "acoustic"), None)
        if mic is None:
            ap.error("no acoustic sensor in the site file")
        files = sorted(p for p in Path(a.audio).rglob("*") if p.suffix.lower() in AUDIO_EXT)
        d, t = audio_stream(files, a.acoustic_model, mic.sensor_id)
        dets += d
        total = max(total, t)
        streams["audio"] = {"files": len(files), "hours": t / 3600, "alarm_windows": len(d)}
    if a.video:
        if not a.weights:
            ap.error("--video needs --weights")
        cam = site.sensor(a.camera) if a.camera else next((s for s in site.sensors if s.sensor_type == "vision"), None)
        if cam is None:
            ap.error("no camera in the site file")
        files = sorted(p for p in Path(a.video).rglob("*") if p.suffix.lower() in VIDEO_EXT)
        conf = a.drone_conf if a.drone_conf is not None else default_drone_conf()
        d, t = video_stream(files, a.weights, a.imgsz, conf, cam)
        dets += d
        total = max(total, t)
        streams["video"] = {"files": len(files), "hours": t / 3600, "drone_detections": len(d), "drone_conf": conf}
    if not dets and not streams:
        ap.error("give --audio and/or --video")
    report = {"site": site.name, "streams": streams, **run_stream(site, dets, total)}
    Path(a.out).write_text(json.dumps(report, indent=2))
    print(f"{report['hours']:.2f} h: {report['warnings']} WARNING ({report['warnings_per_hour']:.1f}/h), "
          f"{report['alerts']} ALERT. Report: {a.out}")
    return 0 if report["pass_zero_alerts"] else 1


if __name__ == "__main__":
    sys.exit(main())
