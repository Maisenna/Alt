"""Radar input: geometry, fusion rules for a fiber-optic drone (T5), and the ingest endpoint.

No real radar data was available; these tests check the code against geometry and the
alert rules written in fusion/engine.py, not against a radar."""
import dataclasses
import json
import math
from pathlib import Path

from fastapi.testclient import TestClient

from dronedetect.core import Detection
from dronedetect.fusion.engine import FusionEngine
from dronedetect.fusion.geo import LocalFrame, bearing_deg, point_in_polygon
from dronedetect.fusion.site import SensorConfig, SiteConfig
from dronedetect.radar import RadarPlot, plot_to_detection
from dronedetect.server.app import create_app

ROOT = Path(__file__).parents[1]
BASE = SiteConfig.load(ROOT / "config" / "demo_site.json")
RADAR = SensorConfig("radar-1", "radar", BASE.lat, BASE.lon, alt_m=20.0, token="radar-secret")
SITE = dataclasses.replace(BASE, sensors=BASE.sensors + [RADAR])
FRAME = LocalFrame(SITE.lat, SITE.lon)
CAM = SITE.sensor("cam-ne")


def radar_at(t, n, e, cls="drone", track="17", alt=40.0):
    rng = math.hypot(n, e)
    el = math.degrees(math.atan2(alt - RADAR.alt_m, rng))
    slant = math.hypot(rng, alt - RADAR.alt_m)
    az = math.degrees(math.atan2(e, n)) % 360
    return plot_to_detection(RADAR.sensor_id, RADAR.lat, RADAR.lon,
                             RadarPlot(t=t, range_m=slant, azimuth_deg=az, elevation_deg=el,
                                       track_id=track, classification=cls, class_confidence=0.8),
                             RADAR.alt_m)


def test_plot_geometry():
    d = plot_to_detection("r", SITE.lat, SITE.lon, RadarPlot(t=0, range_m=1000, azimuth_deg=90, elevation_deg=0))
    n, e = FRAME.to_ne(d.position.lat, d.position.lon)
    assert abs(n) < 0.5 and abs(e - 1000) < 0.5
    # 1 degree of azimuth error at 1 km is about 17.5 m
    assert abs(d.extra["pos_sigma_m"] - 1000 * math.radians(1)) < 0.01
    d = plot_to_detection("r", SITE.lat, SITE.lon, RadarPlot(t=0, range_m=500, azimuth_deg=0, elevation_deg=30), 10)
    assert abs(d.position.alt_m - (10 + 250)) < 1e-6
    n, e = FRAME.to_ne(d.position.lat, d.position.lon)
    assert abs(n - 500 * math.cos(math.radians(30))) < 0.5


def test_fiber_drone_seen_only_by_radar():
    """T5: no RF at all. The radar alone takes it from INFO to WARNING to ALERT, and only
    after it has been inside the protected zone for RADAR_SUSTAIN_S."""
    f = FusionEngine(SITE)
    levels = []
    for t in range(0, 160):
        n = 1500 - 10.0 * t  # straight in from the north at 10 m/s
        f.ingest(radar_at(float(t), n, 0.0))
        levels.append((t, n, next(iter(f.tracks.values())).level))
    assert len(f.tracks) == 1
    assert all(lv == "INFO" for (_, n, lv) in levels if n > 1050)
    assert any(lv == "WARNING" for (_, n, lv) in levels)
    first_alert = next(t for (t, _, lv) in levels if lv == "ALERT")
    first_in_zone = next(t for (t, n, _) in levels if point_in_polygon(*FRAME.to_latlon(n, 0.0), SITE.protected_zone))
    assert first_alert - first_in_zone >= 3
    assert first_alert - first_in_zone <= 4
    snap = f.snapshots(160)[0]
    assert snap["pilot"] is None and snap["drone_id"] is None


def test_radar_bird_never_alerts_even_with_microphone():
    f = FusionEngine(SITE)
    for t in range(0, 30):
        f.ingest(radar_at(float(t), 50.0 - t, 0.0, cls="bird", track="9"))
        f.ingest(Detection("mic-ne", "acoustic", t=t + 0.5, confidence=0.9))
    assert not any(a.level == "ALERT" for a in f.alerts)


def test_radar_unknown_class_plus_camera_is_one_track_and_alerts():
    f = FusionEngine(SITE)
    cn, ce = FRAME.to_ne(CAM.lat, CAM.lon)
    for t in range(0, 6):
        n, e = 600.0 - 5 * t, 900.0  # outside the zone, inside the warning radius, in the camera's view
        f.ingest(radar_at(float(t), n, e, cls="unknown"))
        f.ingest(Detection("cam-ne", "vision", t=t + 0.1, confidence=0.7, bearing_deg=bearing_deg(cn, ce, n, e)))
    assert len(f.tracks) == 1
    tr = next(iter(f.tracks.values()))
    assert tr.level == "ALERT"
    assert any("independent sensors agree" in r for r in tr.reasons)


def test_radar_unknown_class_alone_stays_warning_in_zone():
    f = FusionEngine(SITE)
    for t in range(0, 20):
        f.ingest(radar_at(float(t), 0.0, 0.0, cls="unknown"))
    assert next(iter(f.tracks.values())).level == "WARNING"


def test_radar_track_number_holds_association_across_a_jump():
    f = FusionEngine(SITE)
    f.ingest(radar_at(0.0, 800.0, 0.0, track="5"))
    f.ingest(radar_at(1.0, 600.0, 0.0, track="5"))  # 200 m jump, beyond the 75 m position gate
    assert len(f.tracks) == 1
    f.ingest(radar_at(1.0, 600.0, 300.0, track="6"))
    assert len(f.tracks) == 2


def test_radar_endpoint(tmp_path):
    site_file = tmp_path / "site.json"
    d = json.loads((ROOT / "config" / "demo_site.json").read_text())
    d["sensors"].append({"sensor_id": "radar-1", "sensor_type": "radar", "lat": SITE.lat, "lon": SITE.lon,
                         "alt_m": 20, "token": "radar-secret"})
    site_file.write_text(json.dumps(d))
    c = TestClient(create_app(str(site_file), str(tmp_path / "t.sqlite"), dashboard_token="dash"))
    plot = {"sensor_id": "radar-1", "range_m": 900, "azimuth_deg": 10, "elevation_deg": 2, "t": 100.0,
            "track_id": "3", "classification": "drone"}
    assert c.post("/api/radar/plots", json=[plot], headers={"X-Sensor-Token": "wrong"}).status_code == 403
    r = c.post("/api/radar/plots", json=[plot], headers={"X-Sensor-Token": "radar-secret"})
    assert r.status_code == 200 and r.json() == {"accepted": 1}
    cam_plot = dict(plot, sensor_id="cam-ne")
    assert c.post("/api/radar/plots", json=[cam_plot], headers={"X-Sensor-Token": "change-me-cam"}).status_code == 422
