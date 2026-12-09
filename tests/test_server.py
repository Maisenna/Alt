from pathlib import Path

from fastapi.testclient import TestClient

from dronedetect.fusion.geo import LocalFrame
from dronedetect.remoteid import messages as m
from dronedetect.remoteid.transports import build_ble_legacy_adv, build_wifi_beacon
from dronedetect.server.app import create_app

SITE = Path(__file__).parents[1] / "config" / "demo_site.json"


def client(tmp_path):
    app = create_app(str(SITE), str(tmp_path / "t.sqlite"), dashboard_token="dash-secret")
    return TestClient(app), app


def beacon_hex(n_m, e_m, counter):
    lat, lon = LocalFrame(59.9489, 10.7344).to_latlon(n_m, e_m)
    msgs = [m.BasicID(2, 1, "1581F5FJD239C00DW22E"),
            m.Location(2, 180, 10, 0, lat, lon, -1000, 120, 0, 60, 10, 4, 4, 3, 1, 1200.0),
            m.System(1, 0, 59.955, 10.72, 1, 0, -1000, -1000, 1, 1, -1000, 200000000),
            m.OperatorID(0, "NOR87astrdge12k8")]
    return build_wifi_beacon(msgs, bytes.fromhex("60601f000001"), counter).hex()


def test_auth(tmp_path):
    c, _ = client(tmp_path)
    assert c.get("/api/tracks").status_code == 401
    assert c.get("/api/tracks?token=dash-secret").status_code == 200
    r = c.post("/api/detections", json={"sensor_id": "cam-ne", "sensor_type": "vision"},
               headers={"X-Sensor-Token": "wrong"})
    assert r.status_code == 403
    r = c.post("/api/detections", json={"sensor_id": "nope", "sensor_type": "vision"},
               headers={"X-Sensor-Token": "change-me-cam"})
    assert r.status_code == 403


def test_raw_remote_id_frames_create_alert(tmp_path):
    c, app = client(tmp_path)
    h = {"X-Sensor-Token": "change-me-rid"}
    t0 = 1_700_000_000.0
    for i, n in enumerate(range(1500, -1, -150)):
        r = c.post("/api/remoteid/frames", headers=h,
                   json=[{"sensor_id": "rid-north", "kind": "wifi", "hex": beacon_hex(n, 0, i), "t": t0 + i}])
        assert r.json() == {"accepted": 1}
    tracks = app.state.dd.engine.snapshots(t0 + 11)
    assert len(tracks) == 1 and tracks[0]["level"] == "ALERT"
    assert tracks[0]["operator_id"] == "NOR87astrdge12k8"
    alerts = c.get("/api/alerts?token=dash-secret").json()
    assert [a["level"] for a in alerts] == ["ALERT", "WARNING"]


def test_ble_frame_and_garbage(tmp_path):
    c, _ = client(tmp_path)
    h = {"X-Sensor-Token": "change-me-rid"}
    adv = build_ble_legacy_adv(m.Location(2, 90, 5, 0, 59.9489, 10.7344, -1000, 50, 0, 40, 10, 4, 4, 3, 1, 10.0), 1)
    r = c.post("/api/remoteid/frames", headers=h,
               json=[{"sensor_id": "rid-north", "kind": "ble", "hex": adv.hex(), "address": "aa:bb"},
                     {"sensor_id": "rid-north", "kind": "wifi", "hex": "deadbeef"}])
    assert r.json() == {"accepted": 1}


def test_retention_purge(tmp_path):
    _, app = client(tmp_path)
    st = app.state.dd
    from dronedetect.fusion.engine import Event
    st.store.add(Event("alert", 0.0, 1, "ALERT", [], {}))
    st.store.add(Event("alert", 40 * 86400.0, 2, "ALERT", [], {}))
    assert st.store.purge(40 * 86400.0) == 1
    assert [a["track_id"] for a in st.store.recent(10)] == [2]
