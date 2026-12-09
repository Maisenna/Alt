from pathlib import Path

from dronedetect.core import Detection
from dronedetect.fusion.site import SiteConfig
from dronedetect.survey import run_stream

SITE = SiteConfig.load(Path(__file__).parents[1] / "config" / "demo_site.json")


def test_microphone_only_noise_warns_but_never_alerts_and_is_traceable():
    dets = [Detection("mic-ne", "acoustic", t=10 + i * 0.5, confidence=0.9,
                      extra={"source_file": "crowd_0001.wav", "offset_s": 10 + i * 0.5}) for i in range(8)]
    r = run_stream(SITE, dets, 3600)
    assert r["alerts"] == 0 and r["pass_zero_alerts"]
    assert r["warnings"] == 1 and abs(r["warnings_per_hour"] - 1) < 1e-9
    src = r["findings"][0]["sources"][0]
    assert src == {"sensor_type": "acoustic", "file": "crowd_0001.wav", "offset_s": 10.0}


def test_sustained_false_camera_track_fails_the_survey():
    dets = [Detection("cam-ne", "vision", t=100 + i * 0.2, confidence=0.6, bearing_deg=60.0,
                      extra={"source_file": "flag.mp4", "offset_s": round(i * 0.2, 2)}) for i in range(25)]
    r = run_stream(SITE, dets, 1800)
    assert r["alerts"] == 1 and not r["pass_zero_alerts"]
    alert = next(f for f in r["findings"] if f["level"] == "ALERT")
    assert alert["sources"][0]["file"] == "flag.mp4"
