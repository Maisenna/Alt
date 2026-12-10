# Setup

Tested on Linux with Python 3.11+. Everything runs without sensor hardware: the replay
harness and the evaluation scripts use simulated or recorded data.

## 1. Core install (fusion server, dashboard, Remote ID, acoustic)

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/pytest -q            # 2 DroneID tests skip unless step 3 is done
```

## 2. Run the server and the demo

```bash
export DD_DASHBOARD_TOKEN=$(python3 -c "import secrets;print(secrets.token_urlsafe(24))")
DD_ALLOW_INSECURE_DEMO=1 DD_SITE=config/demo_site.json .venv/bin/uvicorn --factory dronedetect.server.app:create_app --port 8000
# second terminal: two Remote ID drones and one simulated camera/mic contact, 4x speed
.venv/bin/python -m dronedetect.replay.simulate --server http://127.0.0.1:8000 --speedup 4
```

Open `http://127.0.0.1:8000/?token=<DD_DASHBOARD_TOKEN>`. Map tiles default to OpenStreetMap.
Use `&tiles=https://your.tile.server/{z}/{x}/{y}.png` for your own or a licensed tile server
(OSM's public servers have a usage policy that does not allow heavy use).

Environment variables:

| Variable | Default | Meaning |
|---|---|---|
| `DD_SITE` | `config/demo_site.json` | Site file: centre, protected-zone polygon, warning radius, sensors, retention |
| `DD_DASHBOARD_TOKEN` | *required* | Token for the dashboard, read APIs and WebSocket (16+ characters) |
| `DD_DB` | `dronedetect.sqlite` | Alert store (alerts only; purged after `retention_days`) |
| `DD_ALLOW_INSECURE_DEMO` | unset | `1` lets the server start with the demo site's weak secrets. Never on a real site |
| `DD_CLOUD_URL` | unset | Website ingest URL, e.g. `https://<site>/api/ingest` (section 9) |
| `DD_SITE_KEY` | unset | The site key the website issued (`dd_live_...`) |
| `DD_UPLINK_S` | `2` | Seconds between state uploads |
| `DD_SITE_DISPLAY_NAME` | site file `name` | Name shown on the website |
| `DD_OUTBOX` | next to `DD_DB` | Disk queue for alerts not yet confirmed by the website |

**Before real use:** run the doctor. The server will not start until it passes:

```bash
python3 -c "import secrets;print(secrets.token_urlsafe(24))"   # one per sensor, and one for the dashboard
.venv/bin/python -m dronedetect.doctor --site config/my_site.json            # add --online to test the website link
```

It checks for weak or shared tokens (including every `change-me-*`), swapped latitude/longitude,
cameras without a heading, a missing dashboard token, and an http (not https) cloud URL.
Then run the server behind a TLS reverse proxy (Caddy, nginx) on the site's own network.

Sensor health: every node that posts, or calls `POST /api/heartbeat {"sensor_id": ...}` with its
token, is marked online for 60 s. `GET /api/health` lists each sensor as online or not, with the
seconds since it was last heard. The ESP32 bridge sends a heartbeat on the board's `# alive` line
every 10 s, so an unplugged board shows as offline instead of as a quiet sky.

### Site file

Copy `config/demo_site.json` and edit it. `protected_zone` is a list of `[lat, lon]` points.
Each sensor has `sensor_id`, `sensor_type` (`remote_id`, `rf_droneid`, `vision`, `acoustic`),
position, and for cameras `heading_deg` and `fov_deg`.

### Sensor API

* `POST /api/detections` with header `X-Sensor-Token`: one detection or a list
  (fields as in `dronedetect/core.py: Detection`).
* `POST /api/remoteid/frames` with header `X-Sensor-Token`: raw frames from simple nodes,
  `[{"sensor_id": "...", "kind": "wifi"|"ble", "hex": "...", "address": "...", "rssi": -70}]`.
  The server parses them. Use this for an ESP32 or a Raspberry Pi in monitor mode.

## 2b. Remote ID receiver on an ESP32 (live)

`firmware/esp32-rid-receiver` is PlatformIO firmware for an ESP32, ESP32-S3 or ESP32-C3 board.
It listens (receive only) for Remote ID in Wi-Fi beacons and NAN frames on one channel
(default 6) and in Bluetooth LE legacy advertising, and writes each frame as a line on USB
serial. A host next to it (a Raspberry Pi or PC) forwards the lines to the server, which does
all decoding:

```bash
cd firmware/esp32-rid-receiver && pio run -e esp32s3 -t upload      # or -e esp32c3 / -e esp32
pip install pyserial
python -m dronedetect.remoteid.serial_bridge --port /dev/ttyACM0 \
    --server http://SERVER:8000 --sensor-id rid-north --token change-me-rid
```

Status: the frame filter (`src/rid_filter.h`) is compiled on the host and tested against the
500 opendroneid-core-c beacon and NAN frames (`tests/test_firmware_filter.py`), and the bridge is
tested into the real server endpoint. The full firmware has **not been compiled or run on a
board here** (the PlatformIO package registry was not reachable). Limits: one Wi-Fi channel at
a time, and no Bluetooth 5 long-range (coded PHY) advertising yet; that needs an S3/C3 with
extended scanning.

## 3. DJI DroneID plugin (optional, AGPL-3.0)

The decoder is the NDSS 2023 receiver from RUB-SysSec. It is not vendored, because it is
AGPL-3.0. Our wrapper starts it as a separate process.

```bash
git clone https://github.com/RUB-SysSec/DroneSecurity ~/dronesecurity
python3 -m venv ~/.venv-droneid
~/.venv-droneid/bin/pip install numpy scipy matplotlib bitarray crcmod setuptools
export DRONEID_RECEIVER=~/dronesecurity DRONEID_PYTHON=~/.venv-droneid/bin/python
.venv/bin/pytest tests/test_droneid_groundtruth.py -v   # decodes the repo's two IQ captures
```

Live use needs an SDR that streams at least 50 MS/s at 2.4/5.8 GHz (for example a USRP
B205mini or B210). An RTL-SDR (≈2.4 MS/s) or HackRF (20 MS/s max) is too slow to capture a
DroneID burst. Upstream also has a live receiver for the USRP; our bridge runs it and posts
CRC-valid payloads to the server. UHD does not work inside a virtualenv (upstream README):

```bash
sudo apt install libuhd-dev uhd-host python3-uhd
DRONEID_RECEIVER=~/dronesecurity DRONEID_PYTHON=python3 \
  python3 -m dronedetect.rf.droneid_live --server http://SERVER:8000 --sensor-id sdr-roof --token ...
```

Upstream warns that 50 MHz live capture needs a powerful machine. Not run on hardware here.

## 4. Vision (optional, Ultralytics is AGPL-3.0)

```bash
# Halmstad drone dataset (CC0): https://github.com/DroneDetectionThesis/Drone-detection-dataset
git lfs install && git clone https://github.com/DroneDetectionThesis/Drone-detection-dataset ~/halmstad
.venv/bin/python scripts/build_vision_dataset.py ~/halmstad data/halmstad_yolo   # split by video, 60/15/25
.venv/bin/python scripts/train_vision.py data/halmstad_yolo/halmstad.yaml 12
```

Starting weights: `yolov8n.pt` from the Ultralytics GitHub releases, put in `models/`.
Training ran on CPU here (about 5 minutes per epoch). A GPU is much faster.

Ultralytics and its weights are AGPL-3.0. If you ship this to others as a network service,
the AGPL asks you to offer them the source. `dronedetect/vision/detector.py` hides the model
behind a small `Backend` interface, so an Apache-2.0 detector (for example YOLOX) can be
swapped in.

## 5. Acoustic (optional)

```bash
git clone https://github.com/karolpiczak/ESC-50 ~/esc50        # CC BY-NC: evaluation only
.venv/bin/python scripts/eval_acoustic.py ~/halmstad ~/esc50
```

This trains on the Halmstad audio clips and measures false alarms on ESC-50. Do **not** use
the DroneAudioDataset (saraalemadi): its licence forbids security and surveillance use.

## 6. Remote ID test vectors (already in `tests/vectors/`)

```bash
git clone https://github.com/opendroneid/opendroneid-core-c ~/odid
ODID_SRC=~/odid tools/odid_vectors/build.sh
```

## 6b. Radar (optional)

Add the radar to the site file with its mounting height:

```json
{"sensor_id": "radar-1", "sensor_type": "radar", "lat": 59.9489, "lon": 10.7344, "alt_m": 20, "token": "..."}
```

A small adapter for your radar posts its plots or tracks (range, true-north azimuth,
elevation, and if available its own track number and class):

```bash
curl -X POST http://SERVER:8000/api/radar/plots -H "X-Sensor-Token: ..." -H "Content-Type: application/json" \
  -d '[{"sensor_id": "radar-1", "range_m": 900, "azimuth_deg": 10, "elevation_deg": 2,
        "track_id": "17", "classification": "drone", "class_confidence": 0.8}]'
```

`classification` is one of `drone`, `bird`, `aircraft`, `unknown`. The server turns each plot
into a position (uncertainty grows with range) and fuses it like Remote ID positions. Many
counter-drone radars speak SAPIENT (BSI Flex 335); a SAPIENT-to-JSON adapter is not written yet.

## 7. Evaluations

```bash
.venv/bin/python scripts/eval_end_to_end.py A                                   # Remote ID flights
.venv/bin/python scripts/eval_end_to_end.py B data/runs/halmstad/weights/best.pt data/halmstad_yolo ~/halmstad
.venv/bin/python scripts/eval_end_to_end.py C ~/esc50                           # drone-free stream (needs B and the acoustic cache)
```

Results go to `docs/results/`. See [RESULTS.md](RESULTS.md).

## 7b. Site survey: false alarms on your own recordings

Before trusting alerts at a new site, record days of its normal background with the real
microphones and cameras (no drones flying), then:

```bash
.venv/bin/python scripts/site_survey.py --site config/my_site.json \
    --audio /recordings/audio --video /recordings/video --weights data/runs/halmstad/weights/best.pt \
    --out survey.json
```

It prints WARNINGs and ALERTs per hour and writes every finding with the file and time it
came from. Exit code 1 means at least one false ALERT. Clips that cause warnings are the
best negatives to add to training for that site. Recordings of people are personal data:
keep them on site and delete them when the survey is done.

## 8. Website scenario (`web/`)

The droned website replays a recorded scenario. It is produced by the real fusion engine
with the real models on held-out videos and clips:

```bash
.venv/bin/python -I scripts/export_scenario.py data/runs/halmstad/weights/best.pt data/halmstad_yolo ~/halmstad ~/esc50
cd web && npm install && npm test && npm run build
```

This writes `web/src/content/scenario.json`. The web tests check that file (privacy on every
frame, and the use-case outcomes), so re-run them after each export.

## Hardware for a first pilot (suggestions, not tested here)

| Sensor | Suggested hardware | Notes |
|---|---|---|
| Remote ID | ESP32-C3/S3 board (Wi-Fi + BLE) forwarding raw frames, or a Raspberry Pi with a monitor-mode Wi-Fi adapter + BLE | Cheapest, highest value. Put it high, with a clear view |
| DJI DroneID | USRP B205mini/B210 + 2.4/5.8 GHz antenna + a small PC | Needs ≥ 50 MS/s |
| Camera | 4K PoE camera, fixed, narrow field of view toward approach routes; GPU box for the detector | Night needs thermal (the Halmstad IR set can train it) |
| Acoustic | 4+ microphone array (e.g. ReSpeaker class) | Only as corroboration; record each site's background first |

## 9. Live on the droned website (optional)

The on-site server can send what its dashboard shows to the droned website, so the customer can
log in from anywhere. Only masked tracks, alerts and sensor health leave the site:
positions in metres from the site centre, pilot positions coarsened to `pilot_precision_m_default`
and operator IDs hidden unless the track is an ALERT (the website masks again on arrival). Raw
audio, video, radio captures and sensor tokens never leave the site.

1. The website operator creates the site and a site key (`web/README.md`, "Live data").
2. On the site server:
   ```bash
   export DD_CLOUD_URL=https://<website>/api/ingest DD_SITE_KEY=dd_live_...
   .venv/bin/python -m dronedetect.doctor --site config/my_site.json --online
   ```
3. Install the service (Debian/Ubuntu):
   ```bash
   sudo useradd --system --home /opt/dronedetect dronedetect
   sudo cp deploy/dronedetect.service /etc/systemd/system/
   sudo install -m 600 -o dronedetect deploy/dronedetect.env.example /etc/dronedetect.env   # then edit it
   sudo systemctl daemon-reload && sudo systemctl enable --now dronedetect
   journalctl -u dronedetect -f
   ```

The uplink sends the state every 2 s. If the network drops, alerts wait in a disk queue and are
sent when it returns (2, 4, 8 ... 300 s between tries); duplicates are ignored by the website. The
website shows "no contact with the site" when it has heard nothing for 30 s, instead of an empty map.
