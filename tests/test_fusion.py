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
