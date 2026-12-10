from pathlib import Path

from dronedetect.core import Detection, GeoPoint
from dronedetect.fusion.engine import FusionEngine
from dronedetect.fusion.geo import LocalFrame
from dronedetect.fusion.site import SiteConfig

SITE = SiteConfig.load(Path(__file__).parents[1] / "config" / "demo_site.json")


def coop(t, n, e, pilot=(59.94, 10.72)):
    lat, lon = LocalFrame(SITE.lat, SITE.lon).to_latlon(n, e)
    return Detection("rid-north", "remote_id", t=t, confidence=0.95, drone_id="1581F5FJD239C00DW22E",
                     position=GeoPoint(lat, lon, 60), pilot_position=GeoPoint(*pilot),
                     extra={"operator_id": "NOR87astrdge12k8"})


def test_cooperative_drone_levels_by_distance():
    f = FusionEngine(SITE)
    f.ingest(coop(0, 3000, 0))
    tr = next(iter(f.tracks.values()))
    assert tr.level == "INFO"
    f.ingest(coop(1, 800, 0))
    f.ingest(coop(2, 700, 0))
    assert tr.level == "WARNING"
    for i, n in enumerate(range(600, -1, -100)):
        f.ingest(coop(3 + i, n, 0))
    assert tr.level == "ALERT"
    assert any(a.level == "ALERT" for a in f.alerts)


def test_pilot_position_masked_until_alert():
    f = FusionEngine(SITE)
    f.ingest(coop(0, 3000, 0, pilot=(59.9312345, 10.7012345)))
    snap = f.snapshots(0)[0]
    assert snap["pilot"]["precision_m"] == 500 and snap["operator_id"] is None
    assert (snap["pilot"]["lat"], snap["pilot"]["lon"]) != (59.9312345, 10.7012345)
    for i, n in enumerate(range(900, -1, -100)):
        f.ingest(coop(1 + i, n, 0, pilot=(59.9312345, 10.7012345)))
    snap = f.snapshots(20)[0]
    assert snap["level"] == "ALERT"
    assert (snap["pilot"]["lat"], snap["pilot"]["lon"]) == (59.9312345, 10.7012345)
    assert snap["operator_id"] == "NOR87astrdge12k8"


def test_acoustic_alone_never_alerts():
    f = FusionEngine(SITE)
    for i in range(120):
        f.ingest(Detection("mic-ne", "acoustic", t=i * 0.5, confidence=0.99))
    assert {tr.level for tr in f.tracks.values()} == {"WARNING"}
    assert not any(a.level == "ALERT" for a in f.alerts)


def test_single_camera_frame_is_warning_sustained_track_is_alert():
    f = FusionEngine(SITE)
    f.ingest(Detection("cam-ne", "vision", t=0, confidence=0.8, bearing_deg=40))
    tr = next(iter(f.tracks.values()))
    assert tr.level == "WARNING"
    t = 0.0
    while t < 3.4:
        t += 0.2
        f.ingest(Detection("cam-ne", "vision", t=t, confidence=0.8, bearing_deg=40 + t))
    assert len(f.tracks) == 1 and tr.level == "ALERT"


def test_camera_plus_microphone_agree():
    f = FusionEngine(SITE)
    f.ingest(Detection("cam-ne", "vision", t=0, confidence=0.7, bearing_deg=50))
    f.ingest(Detection("mic-ne", "acoustic", t=0.5, confidence=0.9))
    assert len(f.tracks) == 1
    assert next(iter(f.tracks.values())).level == "ALERT"


def test_tracks_expire():
    f = FusionEngine(SITE)
    f.ingest(Detection("cam-ne", "vision", t=0, confidence=0.7, bearing_deg=50))
    ev = f.tick(20)
    assert not f.tracks and ev[0].kind == "track_closed"


def test_two_drones_stay_separate():
    f = FusionEngine(SITE)
    a = coop(0, 500, 0)
    b = Detection("rid-north", "remote_id", t=0, drone_id="OTHER", position=GeoPoint(59.9489, 10.7300, 50))
    f.ingest(a)
    f.ingest(b)
    assert len(f.tracks) == 2


def _two_camera_site():
    import copy
    from dronedetect.fusion.site import SensorConfig
    site = copy.deepcopy(SITE)
    f = LocalFrame(site.lat, site.lon)
    for sid, (n, e) in {"cam-a": (150.0, -150.0), "cam-b": (150.0, 150.0)}.items():
        lat, lon = f.to_latlon(n, e)
        site.sensors.append(SensorConfig(sid, "vision", lat, lon))
    return site, f


def test_two_cameras_triangulate_a_position():
    import math, random
    from dronedetect.fusion.geo import bearing_deg
    site, frame = _two_camera_site()
    f = FusionEngine(site)
    rng = random.Random(0)
    target = (700.0, 100.0)
    for i in range(10):
        t = i * 0.2
        for sid, (n, e) in {"cam-a": (150.0, -150.0), "cam-b": (150.0, 150.0)}.items():
            b = bearing_deg(n, e, *target) + rng.gauss(0, 1.0)
            f.ingest(Detection(sid, "vision", t=t, confidence=0.8, bearing_deg=b))
    assert len(f.tracks) == 1
    snap = f.snapshots(1.8)[0]
    assert snap["position"]["source"] == "triangulated"
    n, e = frame.to_ne(snap["position"]["lat"], snap["position"]["lon"])
    err = math.hypot(n - target[0], e - target[1])
    assert err < 3 * snap["position"]["sigma_m"] and err < 40


def test_parallel_bearings_give_no_position():
    site, _ = _two_camera_site()
    f = FusionEngine(site)
    f.ingest(Detection("cam-a", "vision", t=0, confidence=0.8, bearing_deg=0))
    f.ingest(Detection("cam-b", "vision", t=0.1, confidence=0.8, bearing_deg=0))
    assert all(tr.kf is None for tr in f.tracks.values())


def test_triangulation_does_not_change_alert_rules():
    site, _ = _two_camera_site()
    f = FusionEngine(site)
    f.ingest(Detection("cam-a", "vision", t=0, confidence=0.8, bearing_deg=30))
    f.ingest(Detection("cam-b", "vision", t=0.1, confidence=0.8, bearing_deg=-30 % 360))
    assert {tr.level for tr in f.tracks.values()} == {"WARNING"}


def test_radio_link_alone_is_warning_only():
    f = FusionEngine(SITE)
    for i in range(120):
        f.ingest(Detection("sdr-1", "rf_spectrum", t=i * 0.5, confidence=0.9, label="fpv_control"))
    assert {tr.level for tr in f.tracks.values()} == {"WARNING"}
    assert not any(a.level == "ALERT" for a in f.alerts)


def test_omni_radio_hit_does_not_turn_one_camera_frame_into_alert():
    # Bluetooth phones are everywhere: an omni rf_spectrum hit joins any nearby track,
    # so it must not count as a second independent sensor.
    f = FusionEngine(SITE)
    f.ingest(Detection("cam-ne", "vision", t=0, confidence=0.8, bearing_deg=40))
    f.ingest(Detection("sdr-1", "rf_spectrum", t=0.2, confidence=0.9, label="fpv_control"))
    assert len(f.tracks) == 1
    assert next(iter(f.tracks.values())).level == "WARNING"


def test_directional_radio_bearing_counts_as_independent_sensor():
    f = FusionEngine(SITE)
    f.ingest(Detection("cam-ne", "vision", t=0, confidence=0.8, bearing_deg=40))
    f.ingest(Detection("cam-ne", "rf_spectrum", t=0.2, confidence=0.9, bearing_deg=45, label="fpv_control"))
    assert len(f.tracks) == 1
    assert next(iter(f.tracks.values())).level == "ALERT"
