# Results

Every number here comes from a script or test in this repository. The raw outputs are in
`docs/results/`. Pass/fail is judged against criteria written down **before** the numbers were
read, except where noted. Criteria marked "set by us" are our own judgement, not taken from a
standard or a paper.

| # | Check | External reference | Result | Verdict |
|---|---|---|---|---|
| 1 | Remote ID decoding | opendroneid-core-c (Apache-2.0), 500 random UAS records, Wi-Fi Beacon + NAN | All fields of all 500 match; re-encoding is byte-identical except one documented equivalent encoding (63.75 m/s) | **PASS** |
| 2 | DJI DroneID decoding | Ground truth in the DroneSecurity README (NDSS 2023), two real IQ captures | Exact match: frame counts, CRC counts, serials, drone and app positions | **PASS** |
| 3 | Remote ID end-to-end time to alert | Criterion set by us (see below) | 24/24 flights; ALERT on the zone-entry tick; ≤ 4 s with 30 % frame loss | **PASS** |
| 4 | Acoustic detection | Halmstad audio (CC0), 5-fold CV; Svanström et al. 2020 as baseline | 29/30 drone clips; median 2.0 s to alarm | **PASS** (different protocol from baseline) |
| 5 | Acoustic false alarms | ESC-50, 2.8 h with no drones | 79.9 alarm windows/h (gated model); 162.4/h without the gate | **FAIL** as a stand-alone alarm |
| 6 | Camera detection | Held-out Halmstad videos; Svanström et al. 2020 visible-camera F1 0.7849 | *Filled in when training finishes* | *pending* |
| 7 | Zero false ALERTs on drone-free data | Criterion from the task: zero false alarms over an hour of drone-free recordings | Microphone stream: 0 ALERT in 2.8 h. Camera stream: *pending* | *pending* |
| — | RF classifier for non-DJI / FPV drones | — | Not built: no openly licensed outdoor RF dataset was reachable | **NOT DONE** |

## 1. Remote ID vs opendroneid-core-c

`tools/odid_vectors/gen_vectors.c` links the reference C library and writes 500 random UAS
records (seed 42) as Wi-Fi Beacon and NAN frames, plus the decoded fields
(`tests/vectors/odid_beacon_vectors.jsonl`, with the library's commit recorded in
`.source`). `tests/test_remoteid_reference.py` checks:

* every field decodes identically from both transports (float tolerance 1e-3, lat/lon 1e-9);
* re-encoding the decoded messages gives the same 25 bytes. The single exception: a speed of
  63.75 m/s has two valid encodings (multiplier bit 1 with value 0, or multiplier 0 with value
  255). The test accepts only that case, and at most 5 times.

## 2. DJI DroneID vs DroneSecurity ground truth

The receiver is RUB-SysSec/DroneSecurity (AGPL-3.0), run as a separate process by
`dronedetect/rf/droneid.py`. `tests/test_droneid_groundtruth.py` decodes the two IQ captures
shipped with that repository and compares the results with the values printed in its README:

| Capture | Candidates | Decoded | CRC OK | Key fields |
|---|---|---|---|---|
| mini2_sm | 10 | 9 | 7 | Mini 2, serial `SysSecWasHere`, app at 51.447176, 7.266528, no drone GPS fix |
| mavic_air_2 | 3 | 1 | 1 | Mavic Air 2, serial 1WNBH3900201N1, drone at 51.446334, 7.267216, 12.8 m |

The test is skipped unless `DRONEID_RECEIVER` is set (see SETUP.md). With it set, it passes.

## 3. Remote ID end-to-end: time to alert

`scripts/eval_end_to_end.py A`. There are 24 flights: 8 approach bearings × 3 speeds (5, 15
and 25 m/s), each 2.5 km in, through the site and 500 m out. Frames are built with our
encoder, parsed by our Wi-Fi parser, tracked and fused exactly as on the server. The run
was repeated with 30 % of frames dropped at random (seed 0).

**Criterion (set by us, not from the literature):** with no loss, ALERT no later than 2 s
after zone entry; with 30 % loss, 95th percentile no later than 4 s; no missed alerts. We found
no published time-to-alert requirement for civilian sites. The 2 s figure is two broadcast
intervals at the 1 Hz rate our simulator uses. We have not checked that rate against the
ASTM text in this session.

| Frame loss | Missed | ALERT latency median / p95 / max | WARNING latency max (from entering 1 km) |
|---|---|---|---|
| 0 % | 0/24 | 0 / 0 / 0 s | 1 s |
| 30 % | 0/24 | 0 / 2 / 4 s | 2 s |

## 4–5. Acoustic

`scripts/eval_acoustic.py`. Training data is Halmstad audio: 30 drone, 30 helicopter and 30
background clips, 10 s each. Features are log-mel plus a harmonic comb. The classifier is
histogram gradient boosting. An alarm needs 3 of 4 one-second windows over the threshold.
The threshold is set for a 2 % window false-alarm rate on out-of-fold negatives.

| Model | Window AUC | Drone clips with alarm | Median time to alarm | False alarms, Halmstad negatives (0.17 h) | False alarms, ESC-50 (2.78 h) |
|---|---|---|---|---|---|
| Logistic regression | 0.929 | 22/30 | 2.5 s | 12/h | — |
| HGB | 0.982 | 28/30 | 2.0 s | 12/h | **162.4/h** (444 of 2,000 clips) |
| HGB + input gate | 0.962 | 29/30 | 2.0 s | 12/h | **79.9/h** (215 of 2,000 clips) |

* **Baseline:** Svanström et al. report audio F1 0.9323 on their own split. Our clip-level
  numbers for the gated model are TP 29, FN 1, FP 2 (2 background clips, 0 helicopter
  clips), which gives F1 ≈ 0.951. The protocols differ (5-fold CV here, a fixed split
  there), so this is not a like-for-like comparison.
* **The gate was designed after seeing the first ESC-50 run fail.** Most of the first
  model's false alarms came from near-silent, padded windows. The gate rejects windows below
  the quietest 1 % of training energy, and windows that are far from all training data
  (Mahalanobis distance on 20 PCA components, above the 99.5th percentile). That halved the
  false alarms but did not fix them. Worst ESC-50 categories after the gate: rain 24/40,
  toilet flush 22/40, brushing teeth 21/40, vacuum cleaner 19/40, chainsaw 17/40.
* **Consequence (already in the fusion rules):** the microphone alone can raise at most a
  WARNING. Over the full 2.8 h ESC-50 stream through the fusion engine, that gave 205
  WARNINGs (73.8 per hour) and **0 ALERTs**.
* **What would fix it:** record about a week of each site's own background and use it as
  negatives. A stadium crowd sounds nothing like ESC-50.

## 6. Camera

*Pending: training of YOLOv8n on the Halmstad training videos is still running. This
section gets per-class precision/recall/F1 at conf 0.5 / IoU 0.5 on the held-out test
videos, next to Svanström et al. (visible camera F1 0.7849, their own split). It also gets
video-level results through the fusion engine: drone videos reaching ALERT and how fast,
and false WARNING/ALERT on bird, airplane and helicopter videos.*

## 7. Drone-free stream

*Pending (camera part).* Microphone part: see 4–5.

## Not done

* **RF spectrum classifier** (for non-DJI drones and FPV): DroneRF (CC BY 4.0) is on
  data.mendeley.com, which is blocked from this build environment. The other datasets found
  are non-commercial or have unclear licences. See RESEARCH.md § 4.
* **Fiber-optic drones (T5):** no RF sensor can see them. They depend on the camera results
  above and on a future radar input.
* **Live hardware tests:** nothing here has run on real sensors yet.
