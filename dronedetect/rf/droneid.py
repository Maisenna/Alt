"""DJI DroneID (OcuSync 2.0) decoding via the DroneSecurity receiver.

The receiver (RUB-SysSec/DroneSecurity, NDSS 2023) is AGPL-3.0, so it is not copied
into this project. It is installed separately and run as a subprocess; we only parse
its printed output. Set DRONEID_RECEIVER to the checkout and DRONEID_PYTHON to its
Python environment (see docs/SETUP.md).

Scope, from the paper: works on OcuSync 2.0 drones (Mini 2, Mavic Air 2 tested).
Newer OcuSync 3/O4 drones may not be decodable; DJI drones also broadcast standard
Remote ID in the EU since 2024, which the remoteid module covers.
"""
from __future__ import annotations

import json
import os
import re
import subprocess
from dataclasses import dataclass
from pathlib import Path

from ..core import Detection, GeoPoint

# numpy>=1.24 removed these aliases; the receiver still uses them.
_SHIM = """
import sys, runpy, numpy as np
for a, t in (('complex', complex), ('float', float), ('int', int), ('bool', bool)):
    if not hasattr(np, a):
        setattr(np, a, t)
src = sys.argv[1]
sys.path.insert(0, src)
sys.argv = ['droneid_receiver_offline.py', '-i', sys.argv[2], '-s', sys.argv[3]]
runpy.run_path(src + '/droneid_receiver_offline.py', run_name='__main__')
"""


@dataclass
class DroneIdRun:
    candidates: int
    decoded_total: int
    crc_ok: int
    crc_errors: int
    payloads: list[dict]  # only payloads whose CRC matched


def parse_receiver_output(text: str) -> DroneIdRun:
    payloads = []
    for block in re.finditer(r"## Drone-ID Payload ##\s*(\{.*?\n\})", text, re.S):
        p = json.loads(block.group(1))
        if p.get("crc-packet") == p.get("crc-calculated"):
            payloads.append(p)
    cand = sum(int(x) for x in re.findall(r"Frame detection: (\d+) candidates", text))
    dec = re.search(r"Decoder: (\d+) total, CRC OK: (\d+) \((\d+) CRC errors\)", text)
    total, ok, err = (int(x) for x in dec.groups()) if dec else (0, 0, 0)
    return DroneIdRun(cand, total, ok, err, payloads)


def run_receiver(iq_file: str | Path, sample_rate: float = 50e6, timeout: int = 1800) -> DroneIdRun:
    src = Path(os.environ["DRONEID_RECEIVER"]) / "src"
    py = os.environ.get("DRONEID_PYTHON", "python3")
    env = dict(os.environ, MPLBACKEND="Agg")
    res = subprocess.run([py, "-c", _SHIM, str(src), str(iq_file), str(sample_rate)],
                         capture_output=True, text=True, timeout=timeout, env=env)
    if res.returncode != 0:
        raise RuntimeError(f"DroneID receiver failed: {res.stderr[-2000:]}")
    return parse_receiver_output(res.stdout)


def payload_to_detection(p: dict, sensor_id: str, t: float) -> Detection | None:
    has_drone = p.get("latitude") not in (None, 0, 0.0) and p.get("longitude") not in (None, 0, 0.0)
    has_app = p.get("app_lat") not in (None, 0, 0.0) and p.get("app_lon") not in (None, 0, 0.0)
    if not (has_drone or has_app):
        return None
    vel = (p["v_north"] / 100.0, p["v_east"] / 100.0) if "v_north" in p else None  # cm/s in DroneID
    return Detection(
        sensor_id=sensor_id,
        sensor_type="rf_droneid",
        t=t,
        confidence=0.95,  # CRC-checked proprietary telemetry
        drone_id=(p.get("serial_number") or "").strip() or None,
        model=p.get("device_type"),
        position=GeoPoint(p["latitude"], p["longitude"], p.get("height")) if has_drone else None,
        pilot_position=GeoPoint(p["app_lat"], p["app_lon"]) if has_app else None,
        home_position=GeoPoint(p["latitude_home"], p["longitude_home"])
        if p.get("latitude_home") not in (None, 0, 0.0) else None,
        velocity_ne=vel,
        extra={"sequence_number": p.get("sequence_number"), "no_gps_fix": not has_drone},
    )
