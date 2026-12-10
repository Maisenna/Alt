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


def intersect_bearings(rays, max_range_m: float = 3000.0, min_cross_deg: float = 10.0):
    """Least-squares intersection of bearing rays in the local north/east frame.

    rays: list of (n, e, bearing_deg, sigma_deg) - sensor position, bearing (true north,
    clockwise) and the bearing's 1-sigma error. Returns (n, e, sigma_m) or None when the
    rays are nearly parallel, the point lies behind a sensor, or it is out of range.
    Each ray is weighted by 1 / (range * sigma)^2, i.e. its cross-range error at the
    estimated point, solved twice so the weights use the estimated ranges.
    """
    import numpy as np

    if len(rays) < 2:
        return None
    dirs = [(math.cos(math.radians(b)), math.sin(math.radians(b))) for (_, _, b, _) in rays]
    widest = max(angle_diff(rays[i][2], rays[j][2]) for i in range(len(rays)) for j in range(i + 1, len(rays)))
    if min(widest, 180 - widest) < min_cross_deg:
        return None
    ranges = [1000.0] * len(rays)
    x = None
    for _ in range(3):
        A = np.zeros((2, 2))
        b = np.zeros(2)
        for (n, e, _, s), u, r in zip(rays, dirs, ranges):
            u = np.array(u)
            P = np.eye(2) - np.outer(u, u)
            w = 1.0 / max(1.0, r * math.radians(max(s, 0.05))) ** 2
            A += w * P
            b += w * P @ np.array([n, e])
        if np.linalg.cond(A) > 1e8:
            return None
        x = np.linalg.solve(A, b)
        ranges = [max(1.0, float(np.dot(x - np.array([n, e]), np.array(u)))) for (n, e, _, _), u in zip(rays, dirs)]
    for (n, e, _, _), u in zip(rays, dirs):
        along = float(np.dot(x - np.array([n, e]), np.array(u)))
        if along <= 0 or along > max_range_m:
            return None
    cov = np.linalg.inv(A)
    sigma = float(math.sqrt(max(np.linalg.eigvalsh(cov))))
    return float(x[0]), float(x[1]), sigma
