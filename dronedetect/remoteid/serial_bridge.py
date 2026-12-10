"""Bridge: ESP32 Remote ID receiver (USB serial) -> server /api/remoteid/frames.

The firmware in firmware/esp32-rid-receiver writes one line per received frame:
    RID {"k":"wifi","r":-61,"h":"8000..."}
    RID {"k":"ble","a":"aa:bb:cc:dd:ee:ff","r":-70,"h":"1e16faff0d..."}
Other lines (starting with "#") are status messages. This bridge stamps each frame with the
host clock, batches them, and posts them with the sensor's token. Decoding happens on the
server.

Run:  python -m dronedetect.remoteid.serial_bridge --port /dev/ttyACM0 \
          --server http://SERVER:8000 --sensor-id rid-north --token ...
Needs pyserial (pip install pyserial).
"""
from __future__ import annotations

import argparse
import json
import logging
import time
import urllib.request
from typing import Callable, Iterable

log = logging.getLogger("rid-bridge")
PREFIX = "RID "


def parse_line(line: str, sensor_id: str, t: float) -> dict | None:
    """One firmware line -> one RawFrame dict for the server, or None if it is not a frame."""
    line = line.strip()
    if not line.startswith(PREFIX):
        return None
    try:
        d = json.loads(line[len(PREFIX):])
        kind = d["k"]
        hx = d["h"]
        bytes.fromhex(hx)
    except (ValueError, KeyError, TypeError):
        return None
    if kind not in ("wifi", "ble"):
        return None
    out = {"sensor_id": sensor_id, "kind": kind, "hex": hx, "t": t}
    if d.get("r") is not None:
        out["rssi"] = float(d["r"])
    if kind == "ble":
        out["address"] = str(d.get("a") or "?")
    return out


def http_poster(server: str, token: str, timeout: float = 5.0) -> Callable[[list[dict]], dict]:
    url = server.rstrip("/") + "/api/remoteid/frames"

    def post(frames: list[dict]) -> dict:
        req = urllib.request.Request(url, data=json.dumps(frames).encode(), method="POST",
                                     headers={"Content-Type": "application/json", "X-Sensor-Token": token})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read())

    return post


def http_heartbeat(server: str, sensor_id: str, token: str, timeout: float = 5.0) -> Callable[[], None]:
    url = server.rstrip("/") + "/api/heartbeat"

    def beat():
        req = urllib.request.Request(url, data=json.dumps({"sensor_id": sensor_id}).encode(), method="POST",
                                     headers={"Content-Type": "application/json", "X-Sensor-Token": token})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            r.read()

    return beat


def run(lines: Iterable[str], sensor_id: str, post: Callable[[list[dict]], dict],
        clock: Callable[[], float] = time.time, batch_s: float = 0.5, max_batch: int = 100,
        heartbeat: Callable[[], None] | None = None, heartbeat_s: float = 10.0) -> int:
    """Read lines until the iterable ends; post batches. Returns the number of frames sent.
    A failed post is logged and the batch is dropped: Remote ID repeats every second, so a
    fresh frame is better than a late one. Any line from the board (the firmware prints
    "# alive" every 10 s) proves it is working, and is passed on as a heartbeat; a dead board
    or cable therefore shows up as an offline sensor on the dashboard."""
    batch, last, sent, last_beat = [], clock(), 0, None
    for line in lines:
        now = clock()
        if heartbeat is not None and (last_beat is None or now - last_beat >= heartbeat_s):
            last_beat = now
            try:
                heartbeat()
            except Exception as e:  # noqa: BLE001 - the receiver must keep running
                log.warning("heartbeat failed (%s)", e)
        f = parse_line(line, sensor_id, now)
        if f is not None:
            batch.append(f)
        if batch and (clock() - last >= batch_s or len(batch) >= max_batch):
            sent += _flush(batch, post)
            batch, last = [], clock()
    if batch:
        sent += _flush(batch, post)
    return sent


def _flush(batch, post) -> int:
    try:
        post(batch)
        return len(batch)
    except Exception as e:  # network errors must not stop the receiver
        log.warning("post failed (%s); dropped %d frames", e, len(batch))
        return 0


def _serial_lines(port: str, baud: int):
    import serial  # pyserial
    with serial.Serial(port, baud, timeout=1) as s:
        while True:
            raw = s.readline()
            if raw:
                yield raw.decode("ascii", errors="replace")


def main(argv=None):
    ap = argparse.ArgumentParser(description="ESP32 Remote ID receiver -> dronedetect server")
    ap.add_argument("--port", required=True)
    ap.add_argument("--baud", type=int, default=921600)
    ap.add_argument("--server", required=True)
    ap.add_argument("--sensor-id", required=True)
    ap.add_argument("--token", required=True)
    a = ap.parse_args(argv)
    logging.basicConfig(level=logging.INFO)
    while True:
        try:
            run(_serial_lines(a.port, a.baud), a.sensor_id, http_poster(a.server, a.token),
                heartbeat=http_heartbeat(a.server, a.sensor_id, a.token))
        except OSError as e:
            log.warning("serial error (%s); retrying in 2 s", e)
            time.sleep(2)


if __name__ == "__main__":
    main()
