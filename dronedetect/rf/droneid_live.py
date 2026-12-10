"""Live DJI DroneID: run DroneSecurity's live receiver (USRP, 50 MS/s) and post detections.

The live receiver (src/droneid_receiver_live.py in RUB-SysSec/DroneSecurity, AGPL-3.0) hops
the 2.4/5.8 GHz DroneID channels and prints every decoded payload as indented JSON. This
module runs it as a separate process, picks the payloads out of its output, keeps only those
whose CRC matches, and posts them to the server as rf_droneid detections.

Run (on the machine with the SDR, outside a virtualenv because of UHD; see docs/SETUP.md):
  DRONEID_RECEIVER=~/DroneSecurity python -m dronedetect.rf.droneid_live \
      --server http://SERVER:8000 --sensor-id sdr-roof --token ... [--gain 0]

Not run on hardware here: no SDR was available. The parsing is tested on the receiver's
output format.
"""
from __future__ import annotations

import argparse
import json
import logging
import os
import subprocess
import time
import urllib.request
from pathlib import Path
from typing import Iterable, Iterator

from .droneid import payload_to_detection

log = logging.getLogger("droneid-live")

_SHIM = """
import sys, runpy, numpy as np
for a, t in (('complex', complex), ('float', float), ('int', int), ('bool', bool)):
    if not hasattr(np, a):
        setattr(np, a, t)
src = sys.argv[1]
sys.path.insert(0, src)
sys.argv = ['droneid_receiver_live.py'] + sys.argv[2:]
runpy.run_path(src + '/droneid_receiver_live.py', run_name='__main__')
"""


def iter_payloads(lines: Iterable[str]) -> Iterator[dict]:
    """Yield CRC-valid payload dicts from the live receiver's printed output.
    A payload is printed as json.dumps(..., indent=4): '{' alone on a line, then fields, then '}'."""
    buf: list[str] | None = None
    for line in lines:
        s = line.rstrip("\n")
        if buf is None:
            if s.strip() == "{":
                buf = [s]
            continue
        buf.append(s)
        if s.strip() == "}" and not s.startswith(" "):
            try:
                p = json.loads("\n".join(buf))
            except ValueError:
                p = None
            buf = None
            if isinstance(p, dict) and "crc-packet" in p and p.get("crc-packet") == p.get("crc-calculated"):
                yield p


def _post(server: str, token: str, items: list[dict]):
    req = urllib.request.Request(server.rstrip("/") + "/api/detections", data=json.dumps(items).encode(),
                                 method="POST", headers={"Content-Type": "application/json", "X-Sensor-Token": token})
    with urllib.request.urlopen(req, timeout=5) as r:
        return json.loads(r.read())


def main(argv=None):
    ap = argparse.ArgumentParser(description="DroneSecurity live receiver -> dronedetect server")
    ap.add_argument("--server", required=True)
    ap.add_argument("--sensor-id", required=True)
    ap.add_argument("--token", required=True)
    ap.add_argument("--gain", type=int, default=0, help="0 = AGC")
    ap.add_argument("--python", default=os.environ.get("DRONEID_PYTHON", "python3"))
    a = ap.parse_args(argv)
    logging.basicConfig(level=logging.INFO)
    src = Path(os.environ["DRONEID_RECEIVER"]) / "src"
    proc = subprocess.Popen([a.python, "-u", "-c", _SHIM, str(src), "-g", str(a.gain)], stdout=subprocess.PIPE,
                            text=True, env=dict(os.environ, MPLBACKEND="Agg"))
    for p in iter_payloads(proc.stdout):
        d = payload_to_detection(p, a.sensor_id, time.time())
        if d is None:
            continue
        try:
            _post(a.server, a.token, [d.to_dict()])
        except OSError as e:
            log.warning("post failed: %s", e)


if __name__ == "__main__":
    main()
