"""Parsing of the DroneSecurity live receiver's output (payloads printed with indent=4)."""
import json

from dronedetect.rf.droneid import payload_to_detection
from dronedetect.rf.droneid_live import iter_payloads

GOOD = {"pkt_len": 88, "serial_number": "TESTSERIAL0000001", "device_type": "Mini 2", "latitude": 51.4468,
        "longitude": 7.2672, "height": 38.4, "v_north": 120, "v_east": -40, "app_lat": 51.4462, "app_lon": 7.2665,
        "latitude_home": 51.4462, "longitude_home": 7.2665, "sequence_number": 1234,
        "crc-packet": "c0a1", "crc-calculated": "c0a1"}


def test_picks_crc_valid_payloads_out_of_receiver_output():
    bad = dict(GOOD, **{"crc-calculated": "ffff", "serial_number": "BAD"})
    text = "\n".join(["Start receiving...", "Center Freq:  2414500000.0 @ 50.0",
                      "Found 2 Drone-ID RF frames in spectrum capture.",
                      json.dumps(GOOD, indent=4), "error decoding packet", json.dumps(bad, indent=4),
                      "{", '    "broken": ', "}", json.dumps(dict(GOOD, sequence_number=1235), indent=4)])
    got = list(iter_payloads(text.splitlines(keepends=True)))
    assert [p["sequence_number"] for p in got] == [1234, 1235]
    d = payload_to_detection(got[0], "sdr-roof", 100.0)
    assert d.drone_id == "TESTSERIAL0000001" and d.sensor_type == "rf_droneid"
    assert d.pilot_position.lat == 51.4462 and d.velocity_ne == (1.2, -0.4)
