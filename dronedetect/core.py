"""Common detection record that every sensor module emits and the fusion service consumes."""
from __future__ import annotations

import time
from dataclasses import asdict, dataclass, field
from typing import Optional

SENSOR_TYPES = ("remote_id", "rf_droneid", "rf_spectrum", "vision", "acoustic", "radar")


@dataclass
class GeoPoint:
    lat: float
    lon: float
    alt_m: Optional[float] = None  # metres above ground or WGS84, see source


@dataclass
class Detection:
    sensor_id: str
    sensor_type: str
    t: float = field(default_factory=time.time)  # unix seconds
    confidence: float = 0.5  # 0..1, calibrated per sensor
    label: str = "drone"
    # Identity (cooperative sources only)
    drone_id: Optional[str] = None  # serial number / Remote ID / DroneID serial
    model: Optional[str] = None
    # Geometry: either an absolute position (Remote ID, DroneID) or a bearing from the sensor
    position: Optional[GeoPoint] = None
    pilot_position: Optional[GeoPoint] = None
    home_position: Optional[GeoPoint] = None
    bearing_deg: Optional[float] = None  # true north, from the sensor's own position
    elevation_deg: Optional[float] = None
    velocity_ne: Optional[tuple[float, float]] = None  # m/s north, east
    extra: dict = field(default_factory=dict)

    def __post_init__(self):
        if self.sensor_type not in SENSOR_TYPES:
            raise ValueError(f"unknown sensor_type {self.sensor_type}")
        self.confidence = float(min(1.0, max(0.0, self.confidence)))

    def to_dict(self) -> dict:
        return asdict(self)

    @classmethod
    def from_dict(cls, d: dict) -> "Detection":
        d = dict(d)
        for k in ("position", "pilot_position", "home_position"):
            if d.get(k) is not None:
                d[k] = GeoPoint(**d[k])
        if d.get("velocity_ne") is not None:
            d["velocity_ne"] = tuple(d["velocity_ne"])
        return cls(**d)
