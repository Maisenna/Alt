"""Foolproofing: the doctor, the refusal to start with weak secrets, sensor health, and the cloud uplink."""
import json
import secrets
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from dronedetect.cloud.uplink import Outbox, Uplink, UplinkError, check_url
from dronedetect.doctor import check_env, main as doctor_main, run as doctor_run, weak_token
from dronedetect.fusion.geo import LocalFrame
from dronedetect.remoteid import messages as m
from dronedetect.remoteid.serial_bridge import run as bridge_run
from dronedetect.remoteid.transports import build_wifi_beacon
from dronedetect.server.app import InsecureConfig, create_app

DEMO = Path(__file__).parents[1] / "config" / "demo_site.json"


def strong_site(tmp_path, **changes):
    d = json.loads(DEMO.read_text())
    for s in d["sensors"]:
        s["token"] = secrets.token_urlsafe(24)
    d.update(changes)
    p = tmp_path / "site.json"
    p.write_text(json.dumps(d))
    return p, d


# ---------------- doctor ----------------

def test_weak_tokens():
    assert weak_token(None) == "missing"
    assert weak_token("change-me-rid")  # the demo tokens
    assert weak_token("x" * 40)  # one repeated character
    assert "change-me" in weak_token("change-me-but-long-enough-123")
    assert weak_token(secrets.token_urlsafe(24)) is None


def test_doctor_flags_demo_site_and_passes_fixed_site(tmp_path, capsys):
    found = doctor_run(str(DEMO), {"DD_DASHBOARD_TOKEN": "demo"})
    errors = [f.text for f in found if f.level == "error"]
    assert sum("sensor token" in e for e in errors) == 4
    assert any("DD_DASHBOARD_TOKEN" in e for e in errors)

    p, _ = strong_site(tmp_path)
    env = {"DD_DASHBOARD_TOKEN": secrets.token_urlsafe(24)}
    assert [f for f in doctor_run(str(p), env) if f.level == "error"] == []


def test_doctor_catches_swapped_coordinates_and_camera_without_heading(tmp_path):
    p, d = strong_site(tmp_path)
    d["sensors"][0]["lat"], d["sensors"][0]["lon"] = d["sensors"][0]["lon"], d["sensors"][0]["lat"]
    cam = next(s for s in d["sensors"] if s["sensor_type"] == "vision")
    del cam["heading_deg"]
    d["sensors"][1]["token"] = d["sensors"][2]["token"]
    p.write_text(json.dumps(d))
    errors = " | ".join(f.text for f in doctor_run(str(p), {"DD_DASHBOARD_TOKEN": secrets.token_urlsafe(24)})
                        if f.level == "error")
    assert "swapped" in errors and "heading_deg" in errors and "share a token" in errors


def test_doctor_cloud_settings():
    key = "dd_live_" + secrets.token_urlsafe(32)
    ok = {"DD_DASHBOARD_TOKEN": secrets.token_urlsafe(24), "DD_CLOUD_URL": "https://droned.example/api/ingest",
          "DD_SITE_KEY": key}
    assert [f for f in check_env(ok) if f.level == "error"] == []
    bad = dict(ok, DD_CLOUD_URL="http://droned.example/api/ingest")
    assert any("https" in f.text for f in check_env(bad))
    assert any("DD_SITE_KEY" in f.text for f in check_env(dict(ok, DD_SITE_KEY="abc")))
    assert any("DD_CLOUD_URL is not" in f.text for f in check_env({k: v for k, v in ok.items() if k != "DD_CLOUD_URL"}))
    assert check_url("http://localhost:3000/api/ingest") is None


def test_doctor_cli_exit_codes(tmp_path, monkeypatch, capsys):
    monkeypatch.setenv("DD_DASHBOARD_TOKEN", "demo")
    assert doctor_main(["--site", str(DEMO)]) == 1
    p, _ = strong_site(tmp_path)
    monkeypatch.setenv("DD_DASHBOARD_TOKEN", secrets.token_urlsafe(24))
    assert doctor_main(["--site", str(p)]) == 0
    assert "Ready." in capsys.readouterr().out
    assert doctor_main(["--site", str(tmp_path / "missing.json")]) == 1


# ---------------- server refuses weak config ----------------

def test_server_refuses_demo_secrets_unless_demo_mode(tmp_path):
    with pytest.raises(InsecureConfig, match="sensor token"):
        create_app(str(DEMO), str(tmp_path / "a.sqlite"), dashboard_token="demo", allow_insecure=False)
    create_app(str(DEMO), str(tmp_path / "b.sqlite"), dashboard_token="demo", allow_insecure=True)
    p, _ = strong_site(tmp_path)
    create_app(str(p), str(tmp_path / "c.sqlite"), dashboard_token=secrets.token_urlsafe(24), allow_insecure=False)


# ---------------- sensor health ----------------

def test_heartbeat_and_health(tmp_path):
    clock = [1000.0]
    app = create_app(str(DEMO), str(tmp_path / "t.sqlite"), dashboard_token="dash")
    st = app.state.dd
    st.clock = lambda: clock[0]
    c = TestClient(app)
    h = c.get("/api/health?token=dash").json()
    assert all(not s["online"] and s["last_seen_age_s"] is None for s in h["sensors"]) and h["uplink"] is None
    assert c.post("/api/heartbeat", json={"sensor_id": "rid-north"}, headers={"X-Sensor-Token": "nope"}).status_code == 403
    assert c.post("/api/heartbeat", json={"sensor_id": "rid-north"},
                  headers={"X-Sensor-Token": "change-me-rid"}).json() == {"ok": True}
    by = {s["id"]: s for s in c.get("/api/health?token=dash").json()["sensors"]}
    assert by["rid-north"]["online"] and not by["cam-ne"]["online"]
    clock[0] += 61
    by = {s["id"]: s for s in c.get("/api/health?token=dash").json()["sensors"]}
    assert not by["rid-north"]["online"] and by["rid-north"]["last_seen_age_s"] == 61.0


def test_bridge_sends_heartbeats_from_alive_lines():
    t = [0.0]
    beats = []

    def clock():
        t[0] += 3.0
        return t[0]
    lines = ["# alive, dropped=0"] * 10
    bridge_run(lines, "rid-north", post=lambda f: {}, clock=clock, heartbeat=lambda: beats.append(t[0]))
    assert len(beats) == 3  # 10 lines, 3 s apart, one heartbeat per 10 s

    def broken():
        raise OSError("server down")
    assert bridge_run(lines, "rid-north", post=lambda f: {}, clock=clock, heartbeat=broken) == 0  # keeps running


# ---------------- uplink ----------------

def alert(i, level="ALERT"):
    return {"t": 100.0 + i, "track_id": i, "level": level, "reasons": ["x"], "track": {"id": i}}


def test_outbox_survives_restart_and_failures(tmp_path):
    t = [1000.0]
    sent, fail = [], [True]

    def post(payload):
        if fail[0]:
            raise UplinkError(None, "network down")
        sent.append(payload)
        return {"ok": True}
    path = str(tmp_path / "o.sqlite")
    up = Uplink(post, Outbox(path), clock=lambda: t[0])
    up.add_alert(alert(1))
    up.add_alert(alert(1))  # same uid: stored once
    assert up.send({"t": t[0], "tracks": []}, {"name": "x"}) is False
    assert up.status()["pending_alerts"] == 1 and up.status()["failures"] == 1
    assert up.send(None, None) is False and len(sent) == 0  # backing off: no attempt within 2 s

    # restart: a new process with the same outbox file still has the alert
    up = Uplink(post, Outbox(path), clock=lambda: t[0])
    up.add_alert(alert(2, "WARNING"))
    fail[0] = False
    assert up.send({"t": t[0], "tracks": []}, {"name": "x"}) is True
    assert [a["uid"] for a in sent[0]["alerts"]] == ["1-ALERT-101.000", "2-WARNING-102.000"]
    assert sent[0]["site"] == {"name": "x"} and sent[0]["v"] == 1
    assert up.status()["pending_alerts"] == 0

    t[0] += 5
    up.send({"t": t[0], "tracks": []}, {"name": "x"})
    assert "site" not in sent[1] and sent[1]["alerts"] == []  # unchanged geometry is not resent every time
    up.send({"t": t[0], "tracks": []}, {"name": "y"})
    assert sent[2]["site"] == {"name": "y"}


def test_backoff_grows_and_bad_key_waits_longest(tmp_path):
    t = [0.0]

    def post(payload):
        raise UplinkError(503, "no database")
    up = Uplink(post, Outbox(str(tmp_path / "o.sqlite")), clock=lambda: t[0])
    waits = []
    for _ in range(10):
        up.send(None, None)
        waits.append(up.next_try - t[0])
        t[0] = up.next_try
    assert waits[:4] == [2, 4, 8, 16] and max(waits) == 300

    def reject(payload):
        raise UplinkError(401, "unknown site key")
    up = Uplink(reject, Outbox(str(tmp_path / "p.sqlite")), clock=lambda: t[0])
    up.send(None, None)
    assert up.next_try - t[0] == 300


def test_outbox_drops_alerts_older_than_retention(tmp_path):
    t = [0.0]
    up = Uplink(lambda p: {}, Outbox(str(tmp_path / "o.sqlite")), clock=lambda: t[0], retention_s=100)
    up.add_alert(alert(1))
    t[0] = 101
    sent = []
    up.post = lambda p: sent.append(p) or {}
    up.send(None, None)
    assert sent[0]["alerts"] == []


def beacon_hex(n, e, counter):
    lat, lon = LocalFrame(59.9489, 10.7344).to_latlon(n, e)
    msgs = [m.BasicID(2, 1, "1581F5FJD239C00DW22E"),
            m.Location(2, 180, 10, 0, lat, lon, -1000, 120, 0, 60, 10, 4, 4, 3, 1, 1200.0),
            m.System(1, 0, 59.955, 10.72, 1, 0, -1000, -1000, 1, 1, -1000, 200000000),
            m.OperatorID(0, "NOR87astrdge12k8")]
    return build_wifi_beacon(msgs, bytes.fromhex("60601f000001"), counter).hex()


def test_server_queues_alerts_for_the_cloud_with_masked_tracks(tmp_path):
    sent = []
    app = create_app(str(DEMO), str(tmp_path / "t.sqlite"), dashboard_token="dash",
                     cloud_post=lambda p: sent.append(p) or {"ok": True})
    st = app.state.dd
    c = TestClient(app)
    t0 = 1_700_000_000.0
    for i, n in enumerate(range(1500, 399, -150)):  # approaches but stays outside the zone: WARNING only
        c.post("/api/remoteid/frames", headers={"X-Sensor-Token": "change-me-rid"},
               json=[{"sensor_id": "rid-north", "kind": "wifi", "hex": beacon_hex(n, 0, i), "t": t0 + i}])
    st.clock = lambda: t0 + 8
    assert st.uplink.send(app.state.cloud_state(t0 + 8), app.state.geometry) is True
    p = sent[0]
    assert [a["level"] for a in p["alerts"]] == ["WARNING"]
    tr = p["state"]["tracks"][0]
    assert tr["level"] == "WARNING" and tr["operator_id"] is None and tr["pilot"]["precision_m"] == 500
    assert 250 < tr["pos"][0] < 500 and abs(tr["pos"][1]) < 5  # metres from the centre, not coordinates
    assert "token" not in json.dumps(p["site"]) and p["site"]["sensors"][0]["id"] == "rid-north"
    rid = next(s for s in p["state"]["health"] if s["id"] == "rid-north")
    assert rid["online"] is True


def test_website_accepts_what_the_uplink_sends(tmp_path):
    """Contract test across languages: a real uplink message through web/src/lib/ingest.ts."""
    import shutil
    import subprocess
    node = shutil.which("node")
    if node is None:
        pytest.skip("node not installed")
    sent = []
    app = create_app(str(DEMO), str(tmp_path / "t.sqlite"), dashboard_token="dash",
                     cloud_post=lambda p: sent.append(p) or {"ok": True})
    c = TestClient(app)
    t0 = 1_700_000_000.0
    for i, n in enumerate(range(1500, -1, -150)):  # into the zone: WARNING then ALERT
        c.post("/api/remoteid/frames", headers={"X-Sensor-Token": "change-me-rid"},
               json=[{"sensor_id": "rid-north", "kind": "wifi", "hex": beacon_hex(n, 0, i), "t": t0 + i}])
    app.state.dd.clock = lambda: t0 + 11
    assert app.state.dd.uplink.send(app.state.cloud_state(t0 + 11), app.state.geometry)
    msg = tmp_path / "msg.json"
    msg.write_text(json.dumps(sent[0]))
    web = Path(__file__).parents[1] / "web" / "src" / "lib" / "ingest.ts"
    script = (f"import {{ parseIngest, maskPayload }} from {json.dumps(str(web))};"
              "import fs from 'node:fs';"
              f"const r = parseIngest(JSON.parse(fs.readFileSync({json.dumps(str(msg))}, 'utf8')));"
              "if (!r.ok) { console.error(r.error); process.exit(1); }"
              "const m = maskPayload(r.value);"
              "console.log(JSON.stringify({levels: m.alerts.map(a => a.level),"
              " op: m.alerts.map(a => a.track && a.track.operator_id)}));")
    out = subprocess.run([node, "--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", script],
                         capture_output=True, text=True, timeout=60)
    assert out.returncode == 0, out.stderr
    res = json.loads(out.stdout)
    assert res["levels"] == ["WARNING", "ALERT"]
    assert res["op"] == [None, "NOR87astrdge12k8"]  # operator ID only kept for the ALERT
