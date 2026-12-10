# Research: what exists, what is missing

Collected December 2026 with web search and scraping (Firecrawl), plus clones of the
repositories named below. Many price and forum items come from **search snippets, not full
pages**. They are marked "(snippet)" and should be checked before anyone quotes them.
Anything not checked in this session is marked as such. Nothing here is invented.

## 1. Short answer

* **Detecting drones that announce themselves is a solved, cheap problem.**
  * Since 1 Jan 2024, EU drones of class C1, C2, C3, C5 and C6, and all drones in the
    specific category, must broadcast Remote ID ([EASA](https://www.easa.europa.eu/en/document-library/general-publications/remote-identification-will-become-mandatory-drones-across), [dronescout](https://dronescout.co/remote-id/)).
  * DJI drones also broadcast their own DroneID. It is not encrypted
    ([Bender 2022](https://arxiv.org/abs/2207.10795)) and it can be decoded with open code
    ([NDSS 2023](https://www.ndss-symposium.org/wp-content/uploads/2023/02/ndss2023_f217_paper.pdf), [RUB-SysSec/DroneSecurity](https://github.com/RUB-SysSec/DroneSecurity)).
  * Both give the drone's position and the **pilot's** position.
* **Detecting drones that do not announce themselves is not solved, open or commercial.**
  This covers homemade/FPV drones, drones with RID removed, and autonomous drones. Camera and
  acoustic models confuse birds, planes and noise with drones (measured in
  [RESULTS.md](RESULTS.md)). RF classifiers need training data that mostly comes with
  non-commercial licences or is hard to reach. Radar is the commercial answer.
* **Commercial systems exist but are expensive** (prices below). Open source has good
  pieces: decoders, ESP32 receivers, datasets, a UK interface standard. What it lacked was a
  site-level system that **fuses** them into one map with alert rules and privacy controls.
  That is what this repository builds.
* **Private sites may only detect.** In Norway, jamming equipment is banned for everyone
  else, and drone neutralisation is a police power. See § 7.

## 2. Standards

| Standard | What it is | Source |
|---|---|---|
| ASTM F3411 | Remote ID message format and transports (Wi-Fi Beacon, Wi-Fi NAN, Bluetooth 4 legacy, Bluetooth 5 long range) | [opendroneid-core-c](https://github.com/opendroneid/opendroneid-core-c) |
| ASD-STAN EN 4709-002 | EU Direct Remote ID: "nearly identical to F3411, and adds the operator registration number" | [dronescout](https://dronescout.co/remote-id/), [ASD-STAN intro (PDF)](https://cms.stan-shop.org/uploads/2024/01/ASD-STAN_DRI_Introduction_to_the_European_digital_RID_UAS_Standard.pdf) |
| opendroneid-core-c | Reference C encoder/decoder (Apache-2.0). 25-byte messages: BasicID 0, Location 1, Auth 2, SelfID 3, System 4, OperatorID 5, Pack 0xF | [GitHub](https://github.com/opendroneid/opendroneid-core-c) |
| SAPIENT / BSI Flex 335 | UK MOD's open interface standard for counter-UAS sensors and fusion (Protobuf). v2.0 March 2024 (secondary source) | [gov.uk](https://www.gov.uk/guidance/sapient-autonomous-sensor-system), [dstl/SAPIENT-Proto-Files](https://github.com/dstl/SAPIENT-Proto-Files), [drone-warfare.com](https://drone-warfare.com/counter-uas/multi-sensor-fusion/) |

Typical Remote ID ranges from dronescout: Bluetooth legacy reaches "up to a few hundred metres";
Wi-Fi Beacon reaches "1 km and more" and is used by "most drones, including DJI". Phones are
poor receivers: "Not on iPhone. Android throttles scans to ~2 per minute"
([dronescout](https://dronescout.co/remote-id/)). That is why a site needs a dedicated receiver.

SAPIENT is the obvious interface to adopt next. It would let this system exchange
detections with commercial C-UAS sensors. It is **not implemented** yet.

## 3. Papers

* **Schiller et al., "Drone Security and the Mysterious Case of DJI's DroneID", NDSS 2023**
  ([paper](https://www.ndss-symposium.org/wp-content/uploads/2023/02/ndss2023_f217_paper.pdf), [code, AGPL-3.0](https://github.com/RUB-SysSec/DroneSecurity)).
  * Reverse-engineers OcuSync 2.0 DroneID. It was tested with a USRP B205-mini, a DJI Mini 2
    and a Mavic Air 2.
  * The live receiver needs "quite powerful machines (for captures at 50 MHz bandwidth)".
    It is a "proof-of-concept… not optimized for bad RF conditions, performance, or range".
* **Svanström, Englund, Alonso-Fernandez, "Real-Time Drone Detection and Tracking With Visible, Thermal and Acoustic Sensors", ICPR 2020** ([arXiv 2007.07396](https://arxiv.org/abs/2007.07396)).
  * Detectors: YOLOv2 for IR and visible video; MFCC + LSTM for audio.
  * Evaluation set: 120 IR and 120 visible clips.
  * F1 at conf 0.5 / IoU 0.5:

    | Sensor | Close | Medium | Distant | Average |
    |---|---|---|---|---|
    | IR | 0.8845 | 0.7786 | 0.6176 | 0.7601 |
    | Visible | 0.8682 | 0.7942 | 0.6922 | 0.7849 |
    | Audio | | | | 0.9323 |

  * Common IR false alarms come from clouds lit by the sun.
  * This is the baseline our vision and audio results are compared with.
* **Bender, "DJI drone IDs are not encrypted", 2022** ([arXiv 2207.10795](https://arxiv.org/abs/2207.10795)).

## 4. Datasets (licence decides what we may use)

| Dataset | Content | Licence | Used here? |
|---|---|---|---|
| [Halmstad drone dataset](https://github.com/DroneDetectionThesis/Drone-detection-dataset) | 285 visible and 365 IR videos (drone, airplane, bird, helicopter), 90 audio clips (drone, helicopter, background), MATLAB labels | **CC0** (LICENSE file) | **Yes**: vision training/test (split by video), audio training |
| [ESC-50](https://github.com/karolpiczak/esc-50) | 2,000 × 5 s environmental sounds, 50 classes, no drones | **CC BY-NC** (README badge; ESC-10 subset CC BY) | **Yes, evaluation only**: acoustic false alarms |
| [DroneSecurity IQ samples](https://github.com/RUB-SysSec/DroneSecurity) | Raw IQ captures of DJI Mini 2 and Mavic Air 2 with the decoded ground truth in the README | AGPL-3.0 repo | **Yes**: DroneID check |
| [DroneRF](https://data.mendeley.com/datasets/f4c2b4n755/1) | 227 RF segments of 3 drones + background, NI-USRP2943R, Qatar University; 3.75 GB | CC BY 4.0 | **Yes, background only**: the 82 drone-free segments, read through the Hugging Face mirror [Goorm-AI-04/DroneRF](https://huggingface.co/datasets/Goorm-AI-04/DroneRF) (Mendeley is blocked here). False-alarm test for the FPV radio detector |
| [RFUAV](https://huggingface.co/datasets/kitofrank/RFUAV) | Raw IQ, 100 MS/s, USRP X310, 37 devices: 31 RC transmitters (FrSky, FlySky, Futaba, RadioMaster, Jumper, SIYI, Skydroid, WFLY, YunZhuo, Radiolink, JR, Herelink, Devention) and 6 DJI/Autel drones | **Apache-2.0** | **Yes**: FPV radio detector development and test (first second of every pack) |
| [DREGON](http://dregon.inria.fr/) | 8-mic array on a drone, with source directions | "personal, educational and academic use only" | **No**: non-commercial |
| [KU Leuven / RMA Drone RF Dataset](https://rdr.kuleuven.be/dataset.xhtml?persistentId=doi:10.48804/HZRVNZ) | IQ at 100 MS/s, 2.44 GHz, USRP X310, anechoic chamber, 7 m | **CC BY-NC 4.0** | No: non-commercial, and lab-only |
| [DroneRFa](https://www.scidb.cn/en/detail?dataSetId=34f0a91e8a544904998b8fdc44477380) | Large RF dataset, Zhejiang University | Not shown in the search result | No: licence unknown |
| [DroneRF2025](https://ieee-dataport.org/documents/dronerf2025) | 6 UAV types + background | Not checked | No |
| [DroneAudioDataset](https://github.com/saraalemadi/DroneAudioDataset) | Indoor propeller recordings + ESC-50/Speech Commands negatives | Licence **forbids** "military, defence, intelligence, security, weapons, surveillance, targeting" use | **No, deliberately**: this project is security use |
| [Anti-UAV](https://github.com/ZhaoJ9014/Anti-UAV) | Thermal/RGB tracking benchmark | Not checked in this session | No |
| CardRF, Drone-vs-Bird (WOSDETC), DREGON | Named in the plan | **Not checked in this session** | No |

**Gap:** there is no openly licensed (commercial use allowed), outdoor, multi-protocol RF
dataset that covers FPV control links (ExpressLRS, Crossfire) and analog video. Without
one, the RF spectrum classifier for non-DJI drones cannot be trained or validated. It is
**not built**.

Papers used for the FPV radio detector and the microphone array (added in the second build round):
* Kaplan et al. 2020, *FHSS-type drone controller detection at 2.4 GHz: an STFT approach*, [arXiv 2003.03614](https://arxiv.org/abs/2003.03614): burst detection plus hop timing, the basis of `rf/fhss.py`.
* EchoHawk ([arXiv 2606.29589](https://arxiv.org/abs/2606.29589)): acoustic drone pipeline; warns that random splits of clips from the same recording session leak, which is why `eval_acoustic_v2.py` also uses block folds.
* DiBiase 2000 (SRP-PHAT), the standard steered-response method used in `acoustic/doa.py`.
* Drone-vs-Bird challenge reports (2025): small-object tricks (multi-scale inference, tiling, tracking to bridge missed frames); the tracking idea is tested in `eval_camera_keep.py`.

## 5. Open-source projects

| Project | What it does | Note |
|---|---|---|
| [opendroneid-core-c](https://github.com/opendroneid/opendroneid-core-c) | RID reference codec (Apache-2.0) | Our decoder is verified against it, byte for byte |
| [RUB-SysSec/DroneSecurity](https://github.com/RUB-SysSec/DroneSecurity) | DJI DroneID receiver (AGPL-3.0) | Used as an external plugin |
| [Kismet DJI DroneID definition](https://github.com/kismetwireless/kismet/blob/master/kaitai_definitions_disabled/dot11_ie_221_dji_droneid.ksy) | Parser for the older Wi-Fi DroneID IE | Sits in Kismet's *disabled* folder |
| [Light_RID_Scanner](https://github.com/luyii-code-1/Light_RID_Scanner) | Raspberry Pi RID Wi-Fi scanner with DJI monitoring and a map | Single sensor, no fusion |
| sxjack/uav_electronic_ids | ESP32 RID transmitter with receive code | Linked from the opendroneid-core-c README |
| Mattbusel/remoteid | Rust RID codec | Linked from opendroneid |
| ArduRemoteID | RID transmitter firmware for ESP32 ([source](https://wezom.com/blog/drone-remote-id)) | Transmit side; useful for tests |
| [ridfinder ESP32 guide](https://ridfinder.com/esp32-remote-id-detector-build-guide/) | "Build a working Remote ID receiver for $8-15" | Hardware for our RID node |
| SeDaFuV ([paper](https://opendl.ifip-tc6.org/db/conf/wmnc/wmnc2025/1571211631.pdf), [JRC](https://publications.jrc.ec.europa.eu/repository/handle/JRC144169)) | C-UAS sensor-fusion **simulator** | Simulation, not a site system |
| [dstl/SAPIENT-Proto-Files](https://github.com/dstl/SAPIENT-Proto-Files) | SAPIENT Protobuf definitions | Interface only |
| DragonSync, alphafox02/DroneID, proto17/dji_droneid, anarkiwi/samples2djidroneid | DroneID/RID tools | **Not checked**: repo metadata was blocked from this environment |

What open source lacked (and this repo adds):

1. one fusion layer over RID, DroneID, camera and microphone, with tracks, alert levels
   and a protected-zone polygon;
2. privacy controls for the pilot data that RID and DroneID broadcast;
3. honest, external checks of each sensor, including false alarms on non-drone data.

## 6. Commercial products and prices (snippets; check before quoting)

* Main vendors: Dedrone (now part of Axon; "emphasizes RF detection and AI-driven command and
  control"), DroneShield ("SensorFusionAI"), and Aaronia AARTOS (a "$20 Million order"
  ([dronesworldmag](https://www.dronesworldmag.com/aaronia-secures-20-million-order-for-its-aartos-drone-detection-system/))).
  The first two are described at [drone-warfare.com](https://drone-warfare.com/counter-uas/multi-sensor-fusion/).
* "Pricing typically ranges from around $10,000 for basic entry-level detection to $200,000+
  for enterprise-grade, multi-sensor coverage"
  ([airsentinel](https://airsentinel.ai/resources/blog/drone-detection-system-cost-roi/)).
* "RF sensors: roughly $15,000 to $60,000 per unit"
  ([airsight](https://www.airsight.com/blog/drone-detection-system-cost)).
* "from $2000 handheld detectors to $1.5M+ enterprise systems"
  ([airsight](https://www.airsight.com/blog/anti-drone-devices-handheld-to-enterprise)).

For a school this is the gap: RID and DroneID detection is cheap to build, while the quoted
commercial pricing starts in the five figures. Vendor interfaces and licensing terms were
not checked in this session.

## 7. Law

### Norway

* **Jammers are banned for private parties.** Ekomloven § 13-2: equipment "beregnet på å
  forstyrre eller hindre lovlig elektronisk kommunikasjon, er ikke tillatt å innføre,
  besitte, bringe i omsetning… sette i drift eller bruke". Penalty: fine or up to six months
  in prison ([Nkom](https://nkom.no/frekvenser-og-elektronisk-utstyr/jammere-og-repeatere/jammere)).
* **Neutralisation is a police power.** Written question Dok. 15:415 (2025–2026), answered
  17.11.2025 by the Minister of Justice
  ([Stortinget](https://www.stortinget.no/no/Saker-og-publikasjoner/Sporsmal/Skriftlige-sporsmal-og-svar/Skriftlig-sporsmal/?qnid=112321)):
  * politiloven § 7 second paragraph covers "alle former for inngrep mot ulovlig
    droneflyging, i ytterste konsekvens nedskyting", including lasers and nets;
  * necessity is covered by straffeloven § 17;
  * police use of frequencies to neutralise drones is allowed by the new ekomlov § 11-13
    "dersom det er fare for liv, helse eller sikkerhet".
* **What a site can do:** detect, document, and call the police. That is this system's job.
* **Privacy:** RID/DroneID pilot positions and camera footage are personal data under the
  GDPR. See [THREAT_MODEL.md § Privacy](THREAT_MODEL.md#privacy-gdpr).

### EU

* Remote ID has been mandatory since 1 Jan 2024 for class C1, C2, C3, C5 and C6 and for all
  drones in the specific category ([EASA](https://www.easa.europa.eu/en/document-library/general-publications/remote-identification-will-become-mandatory-drones-across)).
  Legacy drones over 250 g are only "recommended" to fit a module
  ([sphengineering](https://www.sphengineering.com/news/drone-remote-id-requirements)).
  So homemade and older drones may legally fly with no RID at all.

### US and others

* Dronescout lists Remote ID as mandatory in the US (2023), Japan (2022), UK (2026) and China
  (2026) ([dronescout](https://dronescout.co/remote-id/)).
* US federal rules on jamming and on intercepting communications were **not checked in this
  session**. Get local legal advice before deploying RF receivers outside Norway/EU.

## 8. Practitioner reports (Reddit search snippets)

* Wi-Fi RID from a DJI Mini detected at "about 5 miles (8.1 km)" from a moving vehicle
  ([r/RTLSDR](https://www.reddit.com/r/RTLSDR/comments/1sjmsc8/5_mile_wifi_remote_id_detection_from_a_moving/)).
* "DJI ID is visible for 10-20km away with the required kit"
  ([r/drones](https://www.reddit.com/r/drones/comments/1slsbco/united_states_people_dont_realize_how_far_remote/)).
* "spend a few hundred on a LimeSDR and decode DroneID"
  ([r/drones](https://www.reddit.com/r/drones/comments/1m5q0nc/drone_identification_remote_id/)).
* Using an ESP32 or SDR to detect analog FPV, telemetry and control signals
  ([r/sdr](https://www.reddit.com/r/sdr/comments/1y8h9bg/learning_to_detect_and_decode_drone_signals_with/)).

These are unverified claims. They agree with the main conclusion: RF ID detection reaches
far, and FPV detection is where people are still experimenting.

## 9. Gaps this project could not close

1. **RF classifier for non-DJI/FPV drones:** no usable open data. Next step: record your own
   (ExpressLRS/Crossfire control, 5.8 GHz analog video) with an SDR, or get data.mendeley.com
   (DroneRF, CC BY 4.0) allowed from the build environment.
2. **Site-specific false alarms:** the acoustic and camera models must be tested on each
   site's own background (crowds, birds, traffic) before they can raise alerts on their own.
3. **Live DroneID capture loop:** the decoder works on files; streaming from an SDR is not
   written.
4. **SAPIENT interface:** not implemented.
5. **Fiber-optic drones (T5 in the threat model):** they emit nothing on RF, so only camera,
   microphone and radar can find them. This repo has no radar input yet.
