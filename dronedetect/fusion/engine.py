"""Multi-sensor fusion: associate detections into tracks and decide alert levels.

Association
  1. Cooperative reports (Remote ID, DJI DroneID) carry an identity: same id -> same track.
     Radar reports that carry the radar's own track number stay on the track it started.
  2. Reports with a position (Remote ID, DroneID, radar) join the nearest positioned track
     within POS_GATE_M.
  3. Bearing-only reports (camera, microphone, direction-finding radio) join a positioned
     track whose bearing from that sensor is within the sensor's gate, else a bearing-only
     track seen recently from a sensor at (nearly) the same place and bearing, else a
     bearing-only track seen from another place whose ray crosses this one in front of
     both sensors and within TRIANG_MAX_RANGE_M.

Position from bearings
  When a track without its own position has fresh bearings (<= TRIANG_MAX_AGE_S) from two or
  more sensors at least TRIANG_MIN_BASELINE_M apart, the rays are intersected by weighted
  least squares (geo.intersect_bearings) and the point feeds the track's Kalman filter with
  the geometric uncertainty. The position is shown on the map and used for distance; it does
  not change the alert rules below. With several drones at once, crossing rays can produce
  ghost points: the engine takes the first consistent crossing and does not resolve that.

Alert levels (rules fixed in code, documented in docs/THREAT_MODEL.md)
  INFO     cooperative drone outside the warning radius
  WARNING  cooperative drone inside the warning radius, or any non-cooperative
           evidence (camera detections, acoustic alarm, radar track inside the warning
           radius)
  ALERT    cooperative drone inside the protected zone or declaring emergency nearby;
           camera track sustained >= VISION_SUSTAIN_S; radar track that the radar
           classifies as a drone, held >= RADAR_SUSTAIN_S inside the protected zone; or two
           independent sensor types (not both cooperative) agreeing on the same track.
  A radar track the radar itself classifies as bird or aircraft stays at INFO and does
  not count as an independent sensor (thresholds set by us, not from a standard).
  Acoustic evidence alone never exceeds WARNING (measured false-alarm rate too high,
  see docs/RESULTS.md).
  rf_spectrum (a drone-like hopping control link or video link found by dronedetect/rf/fhss.py)
  alone never exceeds WARNING either: Bluetooth hops in the same way (docs/RESULTS.md). An
  rf_spectrum detection without a bearing (omni antenna) does not count as an independent
  sensor for ALERT, because it would join any other track nearby; with a bearing from a
  directional antenna that matched the track, it counts.
"""
from __future__ import annotations

import itertools
import math
from collections import deque
from dataclasses import dataclass, field

import numpy as np

from ..core import Detection, GeoPoint
from .geo import LocalFrame, angle_diff, bearing_deg, intersect_bearings, point_in_polygon, round_position
from .site import SiteConfig

LEVELS = ["NONE", "INFO", "WARNING", "ALERT"]
COOPERATIVE = {"remote_id", "rf_droneid"}
POS_GATE_M = 75.0
BEARING_GATE = {"vision": 6.0, "acoustic": 25.0, "rf_spectrum": 30.0}
# 1-sigma bearing error per sensor type, used to weight triangulation (set by us; the
# acoustic value is checked in docs/RESULTS.md, the others are typical, not measured here)
BEARING_SIGMA_DEG = {"vision": 1.0, "acoustic": 8.0, "rf_spectrum": 12.0}
TRIANG_MIN_BASELINE_M = 20.0
TRIANG_MAX_AGE_S = 2.0
TRIANG_MAX_RANGE_M = 3000.0
COLOCATED_M = 60.0
EVIDENCE_WINDOW_S = 10.0
VISION_SUSTAIN_S = 3.0
VISION_MIN_HIT_RATE = 0.6
VISION_FRAME_DT = 0.2  # nominal camera node rate, 5 Hz
EXPIRE_S = {"coop": 30.0, "noncoop": 8.0}
POS_NOISE_M = {"remote_id": 5.0, "rf_droneid": 5.0, "radar": 15.0}
RADAR_SUSTAIN_S = 3.0
RADAR_NOT_DRONE = {"bird", "aircraft"}


class _KF:
    """Constant-velocity Kalman filter in local north/east metres."""

    def __init__(self, n, e, t, r):
        self.x = np.array([n, e, 0.0, 0.0])
        self.P = np.diag([r * r, r * r, 100.0, 100.0])
        self.t = t

    def predict(self, t, q=2.0):
        dt = max(0.0, t - self.t)
        F = np.eye(4)
        F[0, 2] = F[1, 3] = dt
        G = np.array([[dt * dt / 2, 0], [0, dt * dt / 2], [dt, 0], [0, dt]])
        self.x = F @ self.x
        self.P = F @ self.P @ F.T + G @ G.T * q * q
        self.t = t

    def update(self, n, e, r, t):
        self.predict(t)
        H = np.array([[1, 0, 0, 0], [0, 1, 0, 0]], dtype=float)
        S = H @ self.P @ H.T + np.eye(2) * r * r
        K = self.P @ H.T @ np.linalg.inv(S)
        self.x = self.x + K @ (np.array([n, e]) - H @ self.x)
        self.P = (np.eye(4) - K @ H) @ self.P

    def position_at(self, t):
        dt = max(0.0, t - self.t)
        return self.x[0] + self.x[2] * dt, self.x[1] + self.x[3] * dt


@dataclass
class Track:
    id: int
    created: float
    last_update: float
    drone_id: str | None = None
    model: str | None = None
    kf: _KF | None = None
    alt_m: float | None = None
    pilot: GeoPoint | None = None
    operator_id: str | None = None
    emergency: bool = False
    bearings: dict = field(default_factory=dict)  # sensor_id -> (t, bearing)
    bearing_types: dict = field(default_factory=dict)  # sensor_id -> sensor_type
    evidence: deque = field(default_factory=lambda: deque(maxlen=2000))  # (t, sensor_type, sensor_id, conf)
    level: str = "NONE"
    reasons: list = field(default_factory=list)
    source_refs: set = field(default_factory=set)  # e.g. "radar-1:17" (a sensor's own track number)
    radar_class: str | None = None
    position_source: str | None = None  # "reported" | "radar" | "triangulated"
    pos_sigma_m: float | None = None
    history: deque = field(default_factory=lambda: deque(maxlen=300))  # (t, lat, lon)

    def types_since(self, t0):
        return {s for (t, s, _, _) in self.evidence if t >= t0}

    @property
    def cooperative(self):
        return any(s in COOPERATIVE for (_, s, _, _) in self.evidence)


@dataclass
class Event:
    kind: str  # "alert" | "level_change" | "track_closed"
    t: float
    track_id: int
    level: str
    reasons: list
    snapshot: dict


class FusionEngine:
    def __init__(self, site: SiteConfig):
        self.site = site
        self.frame = LocalFrame(site.lat, site.lon)
        self.tracks: dict[int, Track] = {}
        self._ids = itertools.count(1)
        self._sensor_ne = {s.sensor_id: self.frame.to_ne(s.lat, s.lon) for s in site.sensors}
        self.alerts: list[Event] = []

    # ---------- association ----------
    def _sensor_pos(self, sensor_id):
        return self._sensor_ne.get(sensor_id, (0.0, 0.0))

    def _find_track(self, d: Detection) -> Track | None:
        ref = d.extra.get("source_track")
        if ref:
            for tr in self.tracks.values():
                if ref in tr.source_refs:
                    return tr
        if d.drone_id:
            for tr in self.tracks.values():
                if tr.drone_id == d.drone_id:
                    return tr
        if d.position:
            n, e = self.frame.to_ne(d.position.lat, d.position.lon)
            best, best_d = None, POS_GATE_M
            for tr in self.tracks.values():
                if tr.kf is None:
                    continue
                pn, pe = tr.kf.position_at(d.t)
                dist = math.hypot(pn - n, pe - e)
                if dist < best_d and not (tr.drone_id and d.drone_id and tr.drone_id != d.drone_id):
                    best, best_d = tr, dist
            return best
        if d.bearing_deg is not None:
            gate = BEARING_GATE.get(d.sensor_type, 10.0)
            sn, se = self._sensor_pos(d.sensor_id)
            best, best_a = None, gate
            for tr in self.tracks.values():
                if tr.kf is not None:
                    pn, pe = tr.kf.position_at(d.t)
                    a = angle_diff(bearing_deg(sn, se, pn, pe), d.bearing_deg)
                else:
                    a = None
                    for sid, (tb, b) in tr.bearings.items():
                        on, oe = self._sensor_pos(sid)
                        if d.t - tb <= 3.0 and math.hypot(on - sn, oe - se) <= COLOCATED_M:
                            g = max(gate, BEARING_GATE.get(self._sensor_type(sid), 10.0))
                            diff = angle_diff(b, d.bearing_deg)
                            if diff <= g:
                                a = diff if a is None else min(a, diff)
                    if a is None:
                        continue
                if a <= best_a:
                    best, best_a = tr, a
            if best is not None:
                return best
            for tr in sorted(self.tracks.values(), key=lambda t: -t.last_update):
                if tr.kf is not None or tr.cooperative:
                    continue
                for sid, (tb, b) in tr.bearings.items():
                    on, oe = self._sensor_pos(sid)
                    if d.t - tb > TRIANG_MAX_AGE_S or math.hypot(on - sn, oe - se) < TRIANG_MIN_BASELINE_M:
                        continue
                    if intersect_bearings([(on, oe, b, 1.0), (sn, se, d.bearing_deg, 1.0)],
                                          max_range_m=TRIANG_MAX_RANGE_M) is not None:
                        return tr
            # a sensor with no bearing (omni microphone) joins any recent non-cooperative track near it
        if d.bearing_deg is None and d.position is None and not d.drone_id:
            recent = [tr for tr in self.tracks.values() if d.t - tr.last_update <= 3.0 and not tr.cooperative]
            if recent:
                return max(recent, key=lambda tr: tr.last_update)
        return None

    def _sensor_type(self, sensor_id):
        s = self.site.sensor(sensor_id)
        return s.sensor_type if s else ""

    # ---------- ingest ----------
    def ingest(self, d: Detection) -> list[Event]:
        tr = self._find_track(d)
        if tr is None:
            tr = Track(id=next(self._ids), created=d.t, last_update=d.t)
            self.tracks[tr.id] = tr
        tr.last_update = max(tr.last_update, d.t)
        tr.evidence.append((d.t, d.sensor_type, d.sensor_id, d.confidence))
        if d.drone_id and d.sensor_type in COOPERATIVE:
            tr.drone_id = tr.drone_id or d.drone_id
        if d.model:
            tr.model = d.model
        if d.extra.get("source_track"):
            tr.source_refs.add(d.extra["source_track"])
        if d.sensor_type == "radar":
            tr.radar_class = d.extra.get("radar_class", "unknown")
        if d.position:
            n, e = self.frame.to_ne(d.position.lat, d.position.lon)
            r = float(d.extra.get("pos_sigma_m") or POS_NOISE_M.get(d.sensor_type, 20.0))
            if tr.kf is None:
                tr.kf = _KF(n, e, d.t, r)
            else:
                tr.kf.update(n, e, r, d.t)
            tr.position_source = "radar" if d.sensor_type == "radar" else "reported"
            tr.pos_sigma_m = r
            tr.alt_m = d.position.alt_m
            lat, lon = self.frame.to_latlon(*tr.kf.position_at(d.t))
            tr.history.append((d.t, lat, lon))
        if d.pilot_position:
            tr.pilot = d.pilot_position
        if d.extra.get("operator_id"):
            tr.operator_id = d.extra["operator_id"]
        if d.extra.get("emergency"):
            tr.emergency = True
        if d.bearing_deg is not None:
            tr.bearings[d.sensor_id] = (d.t, d.bearing_deg)
            tr.bearing_types[d.sensor_id] = d.sensor_type
            self._triangulate(tr, d.t)
        return self._evaluate(tr, d.t)

    def _triangulate(self, tr: Track, now: float):
        if tr.position_source in ("reported", "radar"):
            return
        rays = []
        for sid, (tb, b) in tr.bearings.items():
            if now - tb <= TRIANG_MAX_AGE_S:
                n, e = self._sensor_pos(sid)
                rays.append((n, e, b, BEARING_SIGMA_DEG.get(self._sensor_type(sid), 10.0)))
        spread = max((math.hypot(a[0] - c[0], a[1] - c[1]) for a in rays for c in rays), default=0.0)
        if len(rays) < 2 or spread < TRIANG_MIN_BASELINE_M:
            return
        fix = intersect_bearings(rays, max_range_m=TRIANG_MAX_RANGE_M)
        if fix is None:
            return
        n, e, sigma = fix
        if tr.kf is None:
            tr.kf = _KF(n, e, now, sigma)
        else:
            tr.kf.update(n, e, sigma, now)
        tr.position_source, tr.pos_sigma_m = "triangulated", sigma
        lat, lon = self.frame.to_latlon(*tr.kf.position_at(now))
        tr.history.append((now, lat, lon))

    def tick(self, now: float) -> list[Event]:
        events = []
        for tr in list(self.tracks.values()):
            limit = EXPIRE_S["coop"] if tr.cooperative else EXPIRE_S["noncoop"]
            if now - tr.last_update > limit:
                del self.tracks[tr.id]
                events.append(Event("track_closed", now, tr.id, tr.level, tr.reasons, self.snapshot(tr, now)))
            else:
                events += self._evaluate(tr, now)
        return events

    # ---------- decision ----------
    def _vision_sustained(self, tr: Track, now: float) -> bool:
        v = [t for (t, s, _, _) in tr.evidence if s == "vision" and t >= now - VISION_SUSTAIN_S - 1]
        if not v:
            return False
        first = min(v)
        span = max(v) - first
        if span < VISION_SUSTAIN_S:
            return False
        expected = span / VISION_FRAME_DT + 1
        return len(v) / expected >= VISION_MIN_HIT_RATE

    def _radar_in_zone_since(self, tr: Track, now: float) -> float | None:
        """How long the radar has kept this track inside the protected zone (None if not now)."""
        pts = [(t, la, lo) for (t, la, lo) in tr.history if t >= now - EVIDENCE_WINDOW_S]
        start = None
        for t, la, lo in pts:
            if point_in_polygon(la, lo, self.site.protected_zone):
                start = t if start is None else start
            else:
                start = None
        return None if start is None else now - start

    def decide(self, tr: Track, now: float) -> tuple[str, list[str]]:
        reasons, level = [], "NONE"
        types = tr.types_since(now - EVIDENCE_WINDOW_S)
        coop = bool(types & COOPERATIVE)
        noncoop = types - COOPERATIVE
        radar_says_not_drone = tr.radar_class in RADAR_NOT_DRONE

        def up(lvl, why):
            nonlocal level
            reasons.append(why)
            if LEVELS.index(lvl) > LEVELS.index(level):
                level = lvl

        if coop and tr.kf is not None:
            n, e = tr.kf.position_at(now)
            lat, lon = self.frame.to_latlon(n, e)
            dist = math.hypot(n, e)
            if point_in_polygon(lat, lon, self.site.protected_zone):
                up("ALERT", "cooperative drone inside protected zone")
            elif dist <= self.site.warning_radius_m:
                up("WARNING", f"cooperative drone {dist:.0f} m from site")
            else:
                up("INFO", f"cooperative drone {dist:.0f} m from site")
            if tr.emergency and dist <= self.site.warning_radius_m:
                up("ALERT", "drone declares emergency nearby")
        elif coop:
            up("WARNING", "cooperative drone without position fix (pilot position only)")
        if "vision" in noncoop:
            up("WARNING", "camera detection")
            if self._vision_sustained(tr, now):
                up("ALERT", f"camera track sustained >= {VISION_SUSTAIN_S:.0f} s")
        if "acoustic" in noncoop:
            up("WARNING", "acoustic detection (corroborating sensor only)")
        if "rf_spectrum" in noncoop:
            up("WARNING", "drone-like radio link (corroborating sensor only)")
            if not any(tr.bearing_types.get(sid) == "rf_spectrum" and now - tb <= EVIDENCE_WINDOW_S
                       for sid, (tb, _) in tr.bearings.items()):
                noncoop = noncoop - {"rf_spectrum"}
        if "radar" in noncoop and not coop and tr.kf is not None:
            n, e = tr.kf.position_at(now)
            lat, lon = self.frame.to_latlon(n, e)
            dist = math.hypot(n, e)
            if radar_says_not_drone:
                up("INFO", f"radar track classified as {tr.radar_class}, {dist:.0f} m from site")
            elif point_in_polygon(lat, lon, self.site.protected_zone):
                held = self._radar_in_zone_since(tr, now) or 0.0
                if tr.radar_class == "drone" and held >= RADAR_SUSTAIN_S:
                    up("ALERT", f"radar: drone held >= {RADAR_SUSTAIN_S:.0f} s inside protected zone")
                else:
                    up("WARNING", "radar track inside protected zone")
            elif dist <= self.site.warning_radius_m:
                up("WARNING", f"radar track {dist:.0f} m from site")
            else:
                up("INFO", f"radar track {dist:.0f} m from site")
        if radar_says_not_drone:
            noncoop = noncoop - {"radar"}
        if len(noncoop) >= 2 or (coop and noncoop):
            up("ALERT", "independent sensors agree: " + ", ".join(sorted(types)))
        return level, reasons

    def _evaluate(self, tr: Track, now: float) -> list[Event]:
        level, reasons = self.decide(tr, now)
        events = []
        old = tr.level
        tr.reasons = reasons
        if level != old:
            tr.level = level
            ev = Event("level_change", now, tr.id, level, reasons, self.snapshot(tr, now))
            events.append(ev)
            if LEVELS.index(level) > LEVELS.index(old) and level in ("WARNING", "ALERT"):
                alert = Event("alert", now, tr.id, level, reasons, self.snapshot(tr, now))
                self.alerts.append(alert)
                events.append(alert)
        return events

    # ---------- output (privacy-aware) ----------
    def snapshot(self, tr: Track, now: float, exact_pilot: bool | None = None) -> dict:
        pos = None
        if tr.kf is not None:
            lat, lon = self.frame.to_latlon(*tr.kf.position_at(now))
            pos = {"lat": lat, "lon": lon, "alt_m": tr.alt_m,
                   "speed_ms": float(math.hypot(tr.kf.x[2], tr.kf.x[3])),
                   "source": tr.position_source,
                   "sigma_m": None if tr.pos_sigma_m is None else round(tr.pos_sigma_m, 1)}
        exact = (tr.level == "ALERT") if exact_pilot is None else exact_pilot
        pilot = None
        if tr.pilot:
            if exact:
                pilot = {"lat": tr.pilot.lat, "lon": tr.pilot.lon, "precision_m": 0}
            else:
                p = self.site.pilot_precision_m_default
                la, lo = round_position(tr.pilot.lat, tr.pilot.lon, p)
                pilot = {"lat": la, "lon": lo, "precision_m": p}
        return {
            "id": tr.id,
            "level": tr.level,
            "reasons": tr.reasons,
            "drone_id": tr.drone_id,
            "model": tr.model,
            "position": pos,
            "pilot": pilot,
            "operator_id": tr.operator_id if exact else None,
            "emergency": tr.emergency,
            "radar_class": tr.radar_class,
            "sensors": sorted(tr.types_since(now - EVIDENCE_WINDOW_S)),
            "bearings": {k: {"t": v[0], "deg": v[1], "sensor_pos": self.frame.to_latlon(*self._sensor_pos(k))}
                         for k, v in tr.bearings.items() if now - v[0] <= 5},
            "first_seen": tr.created,
            "last_seen": tr.last_update,
            "trail": [[la, lo] for (_, la, lo) in list(tr.history)[-60:]],
        }

    def snapshots(self, now: float) -> list[dict]:
        return [self.snapshot(tr, now) for tr in self.tracks.values() if tr.level != "NONE"]
