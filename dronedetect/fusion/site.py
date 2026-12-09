"""Site configuration: where the sensors are and what is protected."""
from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path


@dataclass
class SensorConfig:
    sensor_id: str
    sensor_type: str
    lat: float
    lon: float
    heading_deg: float | None = None  # camera / microphone array orientation
    fov_deg: float | None = None
    alt_m: float | None = None  # mounting height above ground (radar elevation -> altitude)
    token: str | None = None  # shared secret a sensor node sends in X-Sensor-Token


@dataclass
class SiteConfig:
    name: str
    lat: float
    lon: float
    protected_zone: list[tuple[float, float]]  # polygon (lat, lon)
    warning_radius_m: float = 1000.0  # cooperative drones closer than this are shown as warnings
    sensors: list[SensorConfig] = field(default_factory=list)
    # Privacy (GDPR): pilot positions and operator IDs are personal data.
    pilot_precision_m_default: float = 500.0  # coarsened unless the track is an ALERT
    retention_days: int = 30

    @staticmethod
    def load(path: str | Path) -> "SiteConfig":
        d = json.loads(Path(path).read_text())
        d["sensors"] = [SensorConfig(**s) for s in d.get("sensors", [])]
        d["protected_zone"] = [tuple(p) for p in d["protected_zone"]]
        return SiteConfig(**d)

    def sensor(self, sensor_id: str) -> SensorConfig | None:
        return next((s for s in self.sensors if s.sensor_id == sensor_id), None)
