"""External check: DJI DroneID decoding vs the published DroneSecurity ground truth.

Ground truth is the expected output printed in RUB-SysSec/DroneSecurity's README for
its two raw IQ recordings. Requires DRONEID_RECEIVER (checkout) and DRONEID_PYTHON.
Pass criterion: frame counts, CRC counts and coordinates match exactly.
"""
import os
from pathlib import Path

import pytest

from dronedetect.rf.droneid import payload_to_detection, run_receiver

RECV = os.environ.get("DRONEID_RECEIVER")
pytestmark = pytest.mark.skipif(not RECV, reason="DRONEID_RECEIVER not set (AGPL plugin, installed separately)")


def test_mini2_matches_readme():
    run = run_receiver(Path(RECV) / "samples" / "mini2_sm")
    assert (run.candidates, run.decoded_total, run.crc_ok, run.crc_errors) == (10, 9, 7, 2)
    apps = {(p["app_lat"], p["app_lon"]) for p in run.payloads}
    assert apps == {(51.447176178716916, 7.266528392911369)}
    # no GPS lock in this capture: drone position absent, pilot position present
    dets = [payload_to_detection(p, "rf1", 0.0) for p in run.payloads]
    assert all(d.position is None and d.pilot_position is not None for d in dets)
    assert {d.model for d in dets} == {"Mini 2"}


def test_mavic_air_2_matches_readme():
    run = run_receiver(Path(RECV) / "samples" / "mavic_air_2")
    assert (run.decoded_total, run.crc_ok, run.crc_errors) == (1, 1, 0)
    p = run.payloads[0]
    assert (p["latitude"], p["longitude"], p["height"]) == (51.44633393111904, 7.26721594197086, 12.8)
    assert (p["app_lat"], p["app_lon"]) == (51.44620788045814, 7.267101350460944)
    d = payload_to_detection(p, "rf1", 0.0)
    assert d.model == "Mavic Air 2" and d.drone_id == "1WNBH3900201N1"
