# dronedetect

Open-source drone **detection and alerting** for schools, headquarters and stadiums.
It fuses several kinds of sensors into one map with tracks, pilot positions and alerts:

| Sensor | What it catches | Status |
|---|---|---|
| Remote ID receiver (Wi-Fi Beacon/NAN, BLE) | Every EU/US drone that follows the Remote ID rules: ID, position, **pilot position** | Built. Decoding matches opendroneid-core-c on 500 random messages |
| DJI DroneID (SDR) | DJI drones even with Remote ID off: serial, position, pilot position | Built (wraps the NDSS 2023 receiver). Matches its published ground truth exactly |
| Camera + YOLO + tracker | Any drone in view, including homemade FPV and radio-silent drones | Built. Tested on held-out Halmstad videos: no false alarms on birds/aircraft, but recall is low (drone F1 0.53, below the published 0.78) |
| FPV / RC radio-link detector (SDR, 2.4 GHz) | Hopping remote controls of FPV and DIY drones, which send no ID | Built, no training data needed. Found 12 of 24 held-out RC transmitters (RFUAV); 1 of 61 drone-free windows flagged; Bluetooth audio fools it. Corroboration only |
| Microphone array | Any drone close enough to hear, and its bearing | Built. Too many false alarms to alert alone; corroboration only. Bearing within a few degrees in simulation, but a louder sound elsewhere can win |

**Detection only.** This software does not jam, spoof or take over drones. In Norway,
private parties may not own or use jammers (ekomloven § 13-2), and neutralising drones is
a police power. See [docs/RESEARCH.md § Law](docs/RESEARCH.md#7-law).

![Dashboard during the replay demo](docs/img/dashboard_alert.png)

## Documents

* [docs/THREAT_MODEL.md](docs/THREAT_MODEL.md): drone classes, which sensor catches which, alert rules, privacy.
* [docs/RESEARCH.md](docs/RESEARCH.md): standards, papers, datasets and their licences, open-source projects, products and prices, law, gaps.
* [docs/RESULTS.md](docs/RESULTS.md): every check, with numbers and pass/fail.
* [docs/SETUP.md](docs/SETUP.md): install, run, plugins, hardware.
* [web/README.md](web/README.md): the **droned** website (Norwegian) with a replay dashboard of a stadium match-day scenario.

## Quick start (no hardware needed)

```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/pytest -q
DD_ALLOW_INSECURE_DEMO=1 DD_DASHBOARD_TOKEN=demo .venv/bin/uvicorn --factory dronedetect.server.app:create_app --port 8000 &
.venv/bin/python -m dronedetect.replay.simulate --speedup 4
# open http://127.0.0.1:8000/?token=demo
```

The demo site uses `change-me` tokens, so the server only starts with `DD_ALLOW_INSECURE_DEMO=1`.
For a real site, run `python -m dronedetect.doctor --site config/your_site.json` first: the server
refuses to start until it reports no errors.

## Layout

```
dronedetect/
  core.py              Detection: the one message every sensor sends
  remoteid/            ASTM F3411 / EN 4709-002 codec, Wi-Fi + BLE parsing, per-drone tracker
  rf/droneid.py        DJI DroneID via the DroneSecurity receiver (separate AGPL process)
  rf/fhss.py           FPV / RC hopping control links and video links in a spectrogram (+ fhss_live.py)
  vision/              YOLO + ByteTrack -> bearing detections
  acoustic/            log-mel + harmonic features, classifier, input gate, k-of-n alarm, SRP-PHAT bearing
  fusion/              Kalman tracks, association, position from crossing bearings, alert levels, privacy masking
  server/              FastAPI: sensor ingest, WebSocket, SQLite alert log, dashboard
  replay/              simulated flights for demos and tests
scripts/               dataset building, training, evaluations, scenario export for the website
web/                   droned: Next.js website + demo dashboard (bokmål)
tests/                 unit tests + reference vectors from opendroneid-core-c
tools/odid_vectors/    C program that generates those vectors
```

## Licences of what this uses

* opendroneid-core-c: Apache-2.0 (used only to generate test vectors).
* DroneSecurity: **AGPL-3.0**. Not included; started as a separate process if you install it.
* Ultralytics YOLO: **AGPL-3.0**. Optional; sits behind a small backend interface so a
  permissively licensed detector can replace it.
* MapLibre GL JS: BSD-3-Clause (vendored in `dronedetect/server/static/vendor/`).
* Data: Halmstad drone dataset (CC0) for training; ESC-50 (CC BY-NC) for evaluation only.

This repository has no licence file yet; that choice is left to the owner.
