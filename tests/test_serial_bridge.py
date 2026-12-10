"""The ESP32 firmware's serial lines, through the bridge, into the real server endpoint."""
import json
from pathlib import Path

from fastapi.testclient import TestClient

from dronedetect.fusion.geo import LocalFrame
from dronedetect.remoteid import messages as m
from dronedetect.remoteid.serial_bridge import parse_line, run
from dronedetect.remoteid.transports import build_ble_legacy_adv, build_wifi_beacon
from dronedetect.server.app import create_app

SITE = Path(__file__).parents[1] / "config" / "demo_site.json"


def beacon(n, e, counter):
    lat, lon = LocalFrame(59.9489, 10.7344).to_latlon(n, e)
    msgs = [m.BasicID(2, 1, "1581F5FJD239C00DW22E"),
            m.Location(2, 180, 10, 0, lat, lon, -1000, 120, 0, 60, 10, 4, 4, 3, 1, 1200.0),
            m.System(1, 0, 59.955, 10.72, 1, 0, -1000, -1000, 1, 1, -1000, 200000000),
            m.OperatorID(0, "NOR87astrdge12k8")]
    return build_wifi_beacon(msgs, bytes.fromhex("60601f000001"), counter)


def test_parse_line():
    assert parse_line("# alive, dropped=0", "rid-north", 1.0) is None
    assert parse_line("RID {not json", "rid-north", 1.0) is None
    assert parse_line('RID {"k":"wifi","h":"zz"}', "rid-north", 1.0) is None
    assert parse_line('RID {"k":"lora","h":"00"}', "rid-north", 1.0) is None
    f = parse_line('RID {"k":"ble","a":"aa:bb:cc:dd:ee:ff","r":-70,"h":"0201"}', "rid-north", 5.0)
    assert f == {"sensor_id": "rid-north", "kind": "ble", "hex": "0201", "t": 5.0, "rssi": -70.0,
                 "address": "aa:bb:cc:dd:ee:ff"}


def test_firmware_lines_reach_fusion(tmp_path):
    app = create_app(str(SITE), str(tmp_path / "t.sqlite"), dashboard_token="dash")
    c = TestClient(app)
    lines = ["# dronedetect rid receiver ready, wifi channel 6"]
    for i, n in enumerate(range(1500, -1, -100)):
        lines.append("RID " + json.dumps({"k": "wifi", "r": -60, "h": beacon(n, 0, i).hex()}))
    ble = build_ble_legacy_adv(m.BasicID(2, 1, "1581F5FJD239C00DW22E"), 1)
    lines.append("RID " + json.dumps({"k": "ble", "a": "aa:bb:cc:dd:ee:ff", "r": -75, "h": ble.hex()}))
    posted = []

    def post(frames):
        posted.append(len(frames))
        r = c.post("/api/remoteid/frames", json=frames, headers={"X-Sensor-Token": "change-me-rid"})
        assert r.status_code == 200
        return r.json()

    clock = iter(range(1000, 2000))
    sent = run(lines, "rid-north", post, clock=lambda: float(next(clock)), batch_s=3)
    assert sent == len(lines) - 1 and len(posted) > 1
    tracks = c.get("/api/tracks?token=dash").json()
    assert len(tracks) == 1 and tracks[0]["drone_id"] == "1581F5FJD239C00DW22E"
    assert tracks[0]["level"] == "ALERT"


def test_failed_post_does_not_stop_the_bridge():
    def post(frames):
        raise OSError("server down")
    assert run(['RID {"k":"wifi","h":"00"}'] * 3, "rid-north", post, batch_s=0) == 0
