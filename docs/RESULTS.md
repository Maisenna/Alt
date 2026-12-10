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
| 6 | Camera detection | Held-out Halmstad videos; Svanström et al. 2020 visible-camera F1 0.7849 | Fixed threshold 0.5: drone F1 0.526. Threshold 0.30 chosen on the validation split: drone F1 **0.780** (precision 0.76, recall 0.80). Per video at 0.30: 28/29 drone videos reach WARNING, 16/29 reach ALERT; 1 of 42 bird/airplane/helicopter videos raises a WARNING and an ALERT (an airplane) | **FAIL**, narrowly (0.780 vs 0.785; different split and detector). The lower threshold traded one false ALERT on an airplane for recall |
| 7 | Zero false ALERTs on drone-free data | Criterion from the task: zero false alarms over an hour of drone-free recordings | 0 ALERTs in 2.8 h of microphone + camera stream. The camera part has only 7 min of unique drone-free footage | **PASS** for the microphone hour; camera part too short to count as an hour |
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

**Setup.** YOLOv8n (Ultralytics, AGPL-3.0) fine-tuned for 12 epochs on the Halmstad
visible-camera videos, 4 classes (drone, airplane, bird, helicopter). The split is by video,
not by frame: per class 60 % train, 15 % validation, 25 % test, fixed seed. The test videos
were never used for training or for choosing anything. Script: `scripts/eval_end_to_end.py B`.
Raw output: `docs/results/end_to_end.json` (`B_camera`).

Validation set (used during training only): mAP50 0.782 over all classes, drone 0.751, bird 0.624.

**Frame level** (1,468 test frames, confidence ≥ 0.5, IoU ≥ 0.5; the 0.5 threshold was fixed
before the run):

| Class | Precision | Recall | F1 |
|---|---|---|---|
| drone | 0.833 | 0.384 | **0.526** |
| airplane | 0.934 | 0.393 | 0.553 |
| bird | 0.750 | 0.207 | 0.324 |
| helicopter | 0.866 | 0.677 | 0.760 |
| average | | | 0.541 |

Svanström et al. (2020) report F1 0.7849 for their visible-camera detector (YOLOv2, their own
split). Our drone F1 of 0.526 is **below that baseline: FAIL.** The splits and detectors
differ, so this is not a like-for-like comparison, but we do not claim to match it.
The weakness is recall: when the model says "drone" it is usually right, but at this
threshold it misses most frames where the drone is small. Next steps, in order: choose the
confidence threshold on the validation set (not the test set), train longer and at a higher
input size (small targets), and add site footage.

**Video level, through the fusion engine** (camera node at confidence 0.25, every 6th frame
= 5 Hz, a fresh engine per video; ALERT needs a track held ≥ 3 s at ≥ 60 % hits):

| Test videos | n | Result |
|---|---|---|
| Drone | 29 | 28 reach WARNING; 15 reach ALERT within the clip. Time to ALERT after the drone is first visible: median 3.2 s, p90 7.2 s, max 9.6 s |
| Bird | 12 (104 s) | 0 WARNING, 0 ALERT |
| Airplane | 15 (159 s) | 0 WARNING, 0 ALERT |
| Helicopter | 15 (155 s) | 0 WARNING, 0 ALERT |

The clips are about 10 s long, so a drone that only becomes trackable late in the clip
cannot reach the 3 s ALERT rule before the clip ends. On a real site the camera sees the
drone for longer. That is an argument, not a measurement.

### 6b. Threshold chosen on the validation split (same 640 px model)

The 0.5 threshold above was fixed before the first run. A detector's threshold is normally chosen
on validation data, so the second run picks the drone confidence with the best drone F1 on the
**validation** videos (grid 0.05 to 0.90), then reports the **test** videos once at that value.
The test split played no part in the choice. Raw output: `end_to_end.json` key `B_camera_640_valthr`.

Validation drone F1 by threshold: 0.20 → 0.796, 0.25 → 0.803, **0.30 → 0.808**, 0.35 → 0.797,
0.40 → 0.758, 0.50 → 0.529. Chosen: **0.30**.

| Class (test, conf ≥ 0.30, IoU ≥ 0.5) | Precision | Recall | F1 |
|---|---|---|---|
| drone | 0.761 | 0.801 | **0.780** |
| airplane | 0.831 | 0.574 | 0.679 |
| bird | 0.534 | 0.540 | 0.537 |
| helicopter | 0.792 | 0.769 | 0.780 |
| average | | | 0.694 |

Drone F1 0.780 is still **below** the published 0.7849, by 0.005: **FAIL**, narrowly, with
the same caveat about different splits and detectors.

Video level at the chosen threshold (camera node: drone confidence 0.30):

| Test videos | n | Result |
|---|---|---|
| Drone | 29 | 28 reach WARNING; **16** reach ALERT. Time to ALERT: median 3.7 s, p90 7.2 s, max 9.4 s |
| Bird | 12 | 0 WARNING, 0 ALERT |
| Airplane | 15 | **1 video raises a WARNING and an ALERT** (false alarm) |
| Helicopter | 15 | 0 WARNING, 0 ALERT |

The trade-off is real: recall roughly doubled on frames, one more drone video reached ALERT,
and one airplane video now raises a false ALERT where the 0.5 threshold raised none. A site
should choose its threshold from its own recordings with `scripts/site_survey.py`, not from
this number. A second training run (24 epochs, 832 px input for small targets, started from
these weights) was stopped after 4 epochs when the machine restarted, so there is no result
from it. Its validation mAP50 after epoch 4 was 0.640 (`data/runs/halmstad_832/results.csv`,
not committed). To finish it: `scripts/train_vision.py data/halmstad_yolo/halmstad.yaml 24 832
data/runs/halmstad/weights/best.pt halmstad_832`, about 10–12 minutes per epoch on this CPU,
then `scripts/eval_end_to_end.py B ... --imgsz 832`, added here as its own row.

## 7. Drone-free stream

Script: `scripts/eval_end_to_end.py C`. The 2,000 ESC-50 clips (2.8 h, no drones; shuffled,
seed 1) are played as one microphone stream, and the 42 non-drone test videos are laid over
it as camera input, through one fusion engine.

| Stream | Input detections | WARNINGs | ALERTs |
|---|---|---|---|
| Microphone only | 968 alarm windows | 205 (73.8 / h) | **0** |
| Camera only | 0 drone detections | 0 | **0** |
| Microphone + camera | 968 | 205 | **0** |

**Verdict: PASS** for the criterion "zero false ALERTs over an hour of drone-free
recordings" on the microphone stream (2.8 h). The camera part rests on only **7 minutes of
unique footage** (0.116 h), repeated about 20 times to fill the timeline. Repeats add no new
evidence, so the camera has **not** been shown false-alarm-free over an hour. That needs
an hour or more of real site video with birds, flags, floodlights and aircraft.

The 205 microphone WARNINGs are real noise for an operator: about one a minute on ESC-50.
They are why the microphone is corroboration only.

## Not done

* **RF spectrum classifier** (for non-DJI drones and FPV): DroneRF (CC BY 4.0) is on
  data.mendeley.com, which is blocked from this build environment. The other datasets found
  are non-commercial or have unclear licences. See RESEARCH.md § 4.
* **Fiber-optic drones (T5):** no RF sensor can see them. They depend on the camera (whose
  recall is the weakest result above) and on a future radar input.
* **Live hardware tests:** nothing here has run on real sensors yet.
