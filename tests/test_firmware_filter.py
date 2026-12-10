"""Compile the ESP32 firmware's frame filter (firmware/esp32-rid-receiver/src/rid_filter.h)
for the host and check it against the opendroneid-core-c reference frames: it must forward
every Remote ID beacon and NAN frame and drop frames without Remote ID."""
import json
import shutil
import subprocess
from pathlib import Path

import pytest

from dronedetect.remoteid import messages as m
from dronedetect.remoteid.transports import build_ble_legacy_adv

ROOT = Path(__file__).parents[1]
FW = ROOT / "firmware" / "esp32-rid-receiver"


@pytest.fixture(scope="module")
def filt(tmp_path_factory):
    cc = shutil.which("cc") or shutil.which("gcc")
    if not cc:
        pytest.skip("no C compiler")
    exe = tmp_path_factory.mktemp("fw") / "filter"
    subprocess.run([cc, "-std=c99", "-Wall", "-Werror", "-o", str(exe), str(FW / "test" / "host_filter_test.c")],
                   check=True)

    def run(items):
        inp = "".join(f"{k} {h}\n" for k, h in items)
        out = subprocess.run([str(exe)], input=inp, capture_output=True, text=True, check=True).stdout.split()
        return [int(x) for x in out]

    return run


def test_forwards_every_reference_beacon_and_nan_frame(filt):
    vec = [json.loads(line) for line in (ROOT / "tests" / "vectors" / "odid_beacon_vectors.jsonl").read_text().split("\n")
           if line.strip()]
    assert len(vec) == 500
    assert filt([("wifi", v["frame"]) for v in vec]) == [1] * 500
    assert filt([("wifi", v["nan_frame"]) for v in vec]) == [1] * 500


def test_drops_frames_without_remote_id(filt):
    v = json.loads((ROOT / "tests" / "vectors" / "odid_beacon_vectors.jsonl").read_text().split("\n")[0])
    beacon = bytes.fromhex(v["frame"])
    plain_beacon = beacon[:36] + bytes([0, 3]) + b"abc"
    data_frame = bytes([0x08]) + beacon[1:]  # same bytes, but a data frame
    probe_req = bytes([0x40]) + beacon[1:]  # management subtype 4
    # The vendor OUI sitting inside the fixed fields (before the IEs) must not count.
    fixed_only = beacon[:24] + bytes([0xFA, 0x0B, 0xBC, 0x0D]) + beacon[28:36]
    assert filt([("wifi", f.hex()) for f in (plain_beacon, data_frame, probe_req, fixed_only, beacon[:20])]) == [0] * 5


def test_ble(filt):
    adv = build_ble_legacy_adv(m.BasicID(2, 1, "1581F5FJD239C00DW22E"), 7)
    other = bytes.fromhex("0201061aff4c000215") + bytes(21)  # an iBeacon
    assert filt([("ble", adv.hex()), ("ble", other.hex()), ("ble", "")]) == [1, 0, 0]
