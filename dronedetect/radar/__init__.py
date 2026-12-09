"""Radar input: turns radar plots/tracks into Detections with an absolute position.

Radar is the one sensor in this system that measures position without the drone sending
anything, so it is what covers fiber-optic FPV (T5) and autonomous drones (T4) beyond the
camera's narrow view. Counter-drone radars report a range, an azimuth, an elevation and
usually their own track number and target class. This module is vendor-neutral: an adapter
for a specific radar (its API, ASTERIX, or SAPIENT / BSI Flex 335) only has to fill in a
RadarPlot.

Not tested against a real radar: no radar or radar recordings were available.
"""
from __future__ import annotations

import math
from dataclasses import dataclass

from ..core import Detection, GeoPoint
from ..fusion.geo import LocalFrame

# Classes a radar may report. Only "drone" lets radar alone raise an ALERT; "bird" and
# "aircraft" are treated as the radar saying "not a drone" (see fusion/engine.py).
RADAR_CLASSES = ("drone", "bird", "aircraft", "unknown")


@dataclass
class RadarPlot:
    t: float
    range_m: float  # slant range from the radar
    azimuth_deg: float  # true north, clockwise
    elevation_deg: float = 0.0
    track_id: str | None = None  # the radar's own track number, if it tracks
    classification: str = "unknown"
    class_confidence: float = 0.5
    radial_velocity_ms: float | None = None
    range_sigma_m: float = 5.0
    azimuth_sigma_deg: float = 1.0

    def __post_init__(self):
        if self.classification not in RADAR_CLASSES:
            self.classification = "unknown"
        if self.range_m < 0:
            raise ValueError("negative range")


def plot_to_detection(sensor_id: str, sensor_lat: float, sensor_lon: float, plot: RadarPlot,
                      sensor_alt_m: float = 0.0) -> Detection:
    """Range/azimuth/elevation from the radar's position -> a positioned Detection.

    The position uncertainty grows with range: an azimuth error of 1 degree is about 17 m
    at 1 km. It is passed to fusion as extra["pos_sigma_m"]."""
    el = math.radians(plot.elevation_deg)
    az = math.radians(plot.azimuth_deg)
    ground = plot.range_m * math.cos(el)
    frame = LocalFrame(sensor_lat, sensor_lon)
    lat, lon = frame.to_latlon(ground * math.cos(az), ground * math.sin(az))
    sigma = max(plot.range_sigma_m, plot.range_m * math.radians(plot.azimuth_sigma_deg))
    extra = {"pos_sigma_m": sigma, "radar_class": plot.classification}
    if plot.track_id is not None:
        extra["source_track"] = f"{sensor_id}:{plot.track_id}"
    if plot.radial_velocity_ms is not None:
        extra["radial_velocity_ms"] = plot.radial_velocity_ms
    conf = plot.class_confidence if plot.classification == "drone" else 0.5
    return Detection(sensor_id=sensor_id, sensor_type="radar", t=plot.t, confidence=conf,
                     label=plot.classification,
                     position=GeoPoint(lat, lon, sensor_alt_m + plot.range_m * math.sin(el)),
                     elevation_deg=plot.elevation_deg, extra={**extra, "azimuth_deg": plot.azimuth_deg % 360})
