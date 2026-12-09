"""Camera node: object detector + per-camera tracker -> bearing-only Detections.

The detector is behind a small interface so the Ultralytics YOLO backend (AGPL-3.0)
can be replaced by a permissively licensed one (e.g. YOLOX, Apache-2.0) without
touching the rest of the system.

Bearing: heading + (x_centre / width - 0.5) * horizontal FOV (pinhole approximation,
good to ~1 degree for FOV <= 60 degrees). Elevation likewise from the vertical position.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable, Protocol

import numpy as np

from ..core import Detection

CLASSES = ["drone", "airplane", "bird", "helicopter"]


@dataclass
class Box:
    cls: str
    conf: float
    x1: float
    y1: float
    x2: float
    y2: float
    track_id: int | None = None


class Backend(Protocol):
    def detect(self, frame: np.ndarray) -> list[Box]: ...


class UltralyticsBackend:
    """YOLO + ByteTrack via the ultralytics package (AGPL-3.0, optional dependency)."""

    def __init__(self, weights: str, conf: float = 0.25, imgsz: int = 640, track: bool = True):
        from ultralytics import YOLO
        self.model = YOLO(weights)
        self.conf = conf
        self.imgsz = imgsz
        self.track = track

    def reset(self):
        if self.track and getattr(self.model, "predictor", None) is not None:
            for tr in getattr(self.model.predictor, "trackers", []) or []:
                tr.reset()

    def detect(self, frame: np.ndarray) -> list[Box]:
        if self.track:
            res = self.model.track(frame, persist=True, conf=self.conf, imgsz=self.imgsz, verbose=False,
                                   tracker="bytetrack.yaml")[0]
        else:
            res = self.model.predict(frame, conf=self.conf, imgsz=self.imgsz, verbose=False)[0]
        out = []
        names = res.names
        ids = res.boxes.id.int().tolist() if res.boxes.id is not None else [None] * len(res.boxes)
        for (x1, y1, x2, y2), c, k, tid in zip(res.boxes.xyxy.tolist(), res.boxes.conf.tolist(),
                                               res.boxes.cls.int().tolist(), ids):
            out.append(Box(names[k], float(c), x1, y1, x2, y2, tid))
        return out


class CameraNode:
    def __init__(self, backend: Backend, sensor_id: str, heading_deg: float, hfov_deg: float,
                 vfov_deg: float | None = None, drone_conf: float = 0.4, tilt_deg: float = 0.0):
        self.backend = backend
        self.sensor_id = sensor_id
        self.heading = heading_deg
        self.hfov = hfov_deg
        self.vfov = vfov_deg
        self.tilt = tilt_deg
        self.drone_conf = drone_conf

    def process(self, frame: np.ndarray, t: float) -> list[Detection]:
        h, w = frame.shape[:2]
        vfov = self.vfov if self.vfov else self.hfov * h / w
        out = []
        for b in self.backend.detect(frame):
            if b.cls != "drone" or b.conf < self.drone_conf:
                continue
            cx = (b.x1 + b.x2) / 2 / w
            cy = (b.y1 + b.y2) / 2 / h
            out.append(Detection(
                sensor_id=self.sensor_id, sensor_type="vision", t=t, confidence=b.conf,
                bearing_deg=(self.heading + (cx - 0.5) * self.hfov) % 360,
                elevation_deg=self.tilt + (0.5 - cy) * vfov,
                extra={"bbox": [round(b.x1), round(b.y1), round(b.x2), round(b.y2)], "track_id": b.track_id},
            ))
        return out


def iter_video(path: str, stride: int = 1) -> Iterable[tuple[int, np.ndarray]]:
    import cv2
    cap = cv2.VideoCapture(path)
    i = 0
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        if i % stride == 0:
            yield i, frame
        i += 1
