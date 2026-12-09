"""Scenario simulator and replay driver.

* cooperative_flight(): a drone flying a straight line while broadcasting Remote ID
  Wi-Fi beacons, produced with our encoder (verified against opendroneid-core-c) and
  consumed through the same parser/tracker/fusion path as live frames.
* `python -m dronedetect.replay.simulate --server URL` streams a demo scenario to a
  running server in real time so the dashboard can be seen working without hardware.
  Camera and microphone detections in the demo are SIMULATED (labelled as such).
"""
from __future__ import annotations

import argparse
import json
import math
import time
import urllib.request
from dataclasses import dataclass

from ..fusion.geo import LocalFrame
from ..fusion.site import SiteConfig
from ..remoteid import messages as m
from ..remoteid.transports import build_wifi_beacon


@dataclass
class FlightPoint:
    t: float
    lat: float
    lon: float
    n: float
    e: float


def straight_path(site: SiteConfig, from_bearing: float, start_dist: float, end_dist: float,
                  speed: float, rate_hz: float, t0: float = 0.0) -> list[FlightPoint]:
    """Fly from start_dist metres out on from_bearing, through the site, to end_dist beyond it."""
    fr = LocalFrame(site.lat, site.lon)
    b = math.radians(from_bearing)
    ux, uy = math.cos(b), math.sin(b)  # unit vector north/east from site towards start
    total = start_dist + end_dist
    pts = []
    steps = int(total / speed * rate_hz) + 1
    for i in range(steps):
        s = start_dist - i * speed / rate_hz
        n, e = ux * s, uy * s
        lat, lon = fr.to_latlon(n, e)
        pts.append(FlightPoint(t0 + i / rate_hz, lat, lon, n, e))
    return pts


def cooperative_frames(points: list[FlightPoint], drone_id: str, mac: bytes, pilot: tuple[float, float],
                       alt_m: float = 60.0, speed: float = 10.0, heading: float = 0.0,
                       operator_id: str = "NOR-SIMULATED-01") -> list[tuple[float, str]]:
    out = []
    for i, p in enumerate(points):
        msgs = [
            m.BasicID(ua_type=2, id_type=1, uas_id=drone_id),
            m.Location(status=2, direction=heading % 360, speed_horizontal=speed, speed_vertical=0,
                       latitude=p.lat, longitude=p.lon, altitude_baro=-1000, altitude_geo=alt_m + 100,
                       height_type=0, height=alt_m, horiz_accuracy=10, vert_accuracy=4, baro_accuracy=0,
                       speed_accuracy=3, ts_accuracy=1, timestamp=(p.t % 3600)),
            m.System(operator_location_type=1, classification_type=1, operator_latitude=pilot[0],
                     operator_longitude=pilot[1], area_count=1, area_radius=0, area_ceiling=-1000,
                     area_floor=-1000, category_eu=1, class_eu=2, operator_altitude_geo=-1000,
                     timestamp=int(p.t) % (2 ** 32)),
            m.OperatorID(0, operator_id),
        ]
        out.append((p.t, build_wifi_beacon(msgs, mac, i).hex()))
    return out


def first_time_in_zone(site: SiteConfig, points: list[FlightPoint]) -> float | None:
    from ..fusion.geo import point_in_polygon
    for p in points:
        if point_in_polygon(p.lat, p.lon, site.protected_zone):
            return p.t
    return None


def first_time_within(points: list[FlightPoint], radius: float) -> float | None:
    for p in points:
        if math.hypot(p.n, p.e) <= radius:
            return p.t
    return None


# ---------------- live demo ----------------

def _post(url: str, path: str, token: str, body) -> None:
    req = urllib.request.Request(url.rstrip("/") + path, data=json.dumps(body).encode(),
                                 headers={"Content-Type": "application/json", "X-Sensor-Token": token}, method="POST")
    urllib.request.urlopen(req, timeout=5).read()


def run_demo(server: str, site: SiteConfig, speedup: float = 1.0):
    rid = next(s for s in site.sensors if s.sensor_type == "remote_id")
    cam = next(s for s in site.sensors if s.sensor_type == "vision")
    mic = next(s for s in site.sensors if s.sensor_type == "acoustic")
    fr = LocalFrame(site.lat, site.lon)
    pilot = fr.to_latlon(-900, -1200)
    a = straight_path(site, 300, 2200, 600, 12, 1)
    b = straight_path(site, 160, 3000, 3000, 15, 1)
    frames_a = cooperative_frames(a, "1581F5FJD239C00SIM01", bytes.fromhex("60601f00aa01"), pilot, heading=120)
    frames_b = cooperative_frames(b, "1581F5FJD239C00SIM02", bytes.fromhex("60601f00aa02"),
                                  fr.to_latlon(-2500, 1500), alt_m=110, speed=15, heading=340)
    # Non-cooperative drone (no Remote ID) approaching camera cam-ne: SIMULATED bearings/mic hits.
    cn, ce = fr.to_ne(cam.lat, cam.lon)
    t_start = time.time()
    duration = max(a[-1].t, 200)
    i = 0
    last_sec = -1
    while True:
        sim_t = (time.time() - t_start) * speedup
        if sim_t > duration:
            break
        now = time.time()
        secs = range(last_sec + 1, int(sim_t) + 1)
        batch = [{"sensor_id": rid.sensor_id, "kind": "wifi", "hex": h, "t": now}
                 for frames in (frames_a, frames_b) for (t, h) in frames if int(t) in secs]
        last_sec = int(sim_t)
        if batch:
            _post(server, "/api/remoteid/frames", rid.token, batch)
        if 60 <= sim_t <= 140:
            k = sim_t - 60
            n, e = cn + 400 - 3 * k, ce + 300 - 2 * k
            bearing = math.degrees(math.atan2(e - ce, n - cn)) % 360
            _post(server, "/api/detections", cam.token,
                  [{"sensor_id": cam.sensor_id, "sensor_type": "vision", "t": now, "confidence": 0.7,
                    "bearing_deg": bearing, "extra": {"simulated": True}}])
            if k > 40 and i % 5 == 0:
                _post(server, "/api/detections", mic.token,
                      [{"sensor_id": mic.sensor_id, "sensor_type": "acoustic", "t": now, "confidence": 0.9,
                        "extra": {"simulated": True}}])
        i += 1
        time.sleep(0.2 / speedup)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--server", default="http://127.0.0.1:8000")
    ap.add_argument("--site", default="config/demo_site.json")
    ap.add_argument("--speedup", type=float, default=1.0)
    args = ap.parse_args()
    run_demo(args.server, SiteConfig.load(args.site), args.speedup)
