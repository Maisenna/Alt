"""Which sensors are talking. A sensor counts as online if it sent anything (detections or a
heartbeat) within `stale_s`. Silence is never mistaken for "no drones": nodes send a heartbeat."""
from __future__ import annotations

from ..fusion.site import SiteConfig

STALE_S = 60.0


class SensorHealth:
    def __init__(self, site: SiteConfig, stale_s: float = STALE_S):
        self.site = site
        self.stale_s = stale_s
        self.last_seen: dict[str, float] = {}

    def seen(self, sensor_id: str, now: float):
        self.last_seen[sensor_id] = now

    def report(self, now: float) -> list[dict]:
        out = []
        for s in self.site.sensors:
            t = self.last_seen.get(s.sensor_id)
            age = None if t is None else max(0.0, now - t)
            out.append({"id": s.sensor_id, "type": s.sensor_type, "online": age is not None and age <= self.stale_s,
                        "last_seen_age_s": None if age is None else round(age, 1)})
        return out
