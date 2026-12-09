"""Local flat-earth conversions around the site centre (accurate to well under 1 m within ~20 km)."""
from __future__ import annotations

import math

R_EARTH = 6_371_000.0


class LocalFrame:
    def __init__(self, lat0: float, lon0: float):
        self.lat0, self.lon0 = lat0, lon0
        self._k = math.cos(math.radians(lat0))

    def to_ne(self, lat: float, lon: float) -> tuple[float, float]:
        n = math.radians(lat - self.lat0) * R_EARTH
        e = math.radians(lon - self.lon0) * R_EARTH * self._k
        return n, e

    def to_latlon(self, n: float, e: float) -> tuple[float, float]:
        return (self.lat0 + math.degrees(n / R_EARTH),
                self.lon0 + math.degrees(e / (R_EARTH * self._k)))


def bearing_deg(n_from: float, e_from: float, n_to: float, e_to: float) -> float:
    return math.degrees(math.atan2(e_to - e_from, n_to - n_from)) % 360


def angle_diff(a: float, b: float) -> float:
    return abs((a - b + 180) % 360 - 180)


def point_in_polygon(lat: float, lon: float, poly: list[tuple[float, float]]) -> bool:
    inside = False
    j = len(poly) - 1
    for i in range(len(poly)):
        yi, xi = poly[i]
        yj, xj = poly[j]
        if (xi > lon) != (xj > lon) and lat < (yj - yi) * (lon - xi) / (xj - xi + 1e-15) + yi:
            inside = not inside
        j = i
    return inside


def round_position(lat: float, lon: float, metres: float) -> tuple[float, float]:
    """Coarsen a position to a grid of about `metres` (privacy masking)."""
    step_lat = metres / 111_320
    step_lon = metres / (111_320 * max(0.1, math.cos(math.radians(lat))))
    return round(lat / step_lat) * step_lat, round(lon / step_lon) * step_lon
