# Threat model

Scope: a fixed site (school, headquarters, stadium) that wants to **know** when a drone is
near or over it, early enough for staff to act: move people indoors, call the police, stop
an event. This system detects and alerts only. In Norway, the EU and the US, only the
authorities may neutralise a drone (jamming, spoofing, takeover, nets, shooting it down).
See [RESEARCH.md § Law](RESEARCH.md#law).

## Drone classes

| # | Class | Example | What it emits | How common at a civilian site |
|---|-------|---------|---------------|-------------------------------|
| T1 | Consumer drone **with** Remote ID | DJI Mini 4 / Air 3 / Mavic 3 bought new in the EU after 1 Jan 2024; any C1–C6 class drone | Wi-Fi Beacon / NAN and/or BLE Remote ID broadcast (ID, position, altitude, speed, **pilot position**), plus its own control/video link | Most drones flown by the public |
| T2 | DJI **without** Remote ID | Older DJI, Remote ID switched off, or pre-2024 legacy drones | DJI DroneID inside the OcuSync/O4 link (serial, drone + pilot position) on 2.4/5.8 GHz | Common: large existing base |
| T3 | Homemade / FPV | 5.8 GHz analog video FPV, ExpressLRS/Crossfire control, open-source flight controller | Control link (868/915 MHz or 2.4 GHz FHSS) and analog/digital video, **no ID, no position** | Growing; the class seen in Ukraine |
| T4 | Autonomous / radio-silent | Pre-programmed GPS waypoints, radios off | Nothing on RF | Rare, but needs no skill beyond flashing firmware |
| T5 | Fiber-optic FPV | FPV quadcopter that pays out an optical fiber (typically 5–20 km) carrying control and live video | **Nothing on RF**, but it is flown live by a pilot and trails a physical fiber back to that pilot | Not reported at civilian sites in the sources checked; widespread in Ukraine since 2024, also seen in Lebanon |

T3, T4 and T5 are the hard cases, and they are what a determined attacker would pick.
T5 is the worst of them: it is radio-silent like T4 but flown live by a pilot like T3, so it
can aim at a moving target and react to what it sees. T1 and T2
cover careless, curious and most rule-breaking flights. Those are by far the most common
incidents at stadiums and schools, and also the ones most likely to be confused with an attack.

## Which sensor catches which class

`●` reliable · `◐` partial / conditions apply · `○` no

| Sensor | T1 Remote ID | T2 DJI no RID | T3 FPV / DIY | T4 radio-silent | T5 fiber | Gives position? | Gives pilot? | Status in this repo |
|--------|:-:|:-:|:-:|:-:|:-:|---|---|---|
| Remote ID receiver (Wi-Fi + BLE) | ● | ○ | ○ (◐ if an add-on RID module is fitted) | ○ | ○ | yes (self-reported) | yes (self-reported) | **Built, verified** against opendroneid-core-c |
| DJI DroneID (SDR, 50 MS/s) | ● if DJI | ● | ○ | ○ | ○ | yes | yes | **Built** (wraps DroneSecurity), **verified** on its IQ captures |
| FPV / RC radio-link detector (SDR, 2.4 GHz) | ◐ | ◐ | ◐ (control + video links) | ○ | ○ | bearing only with a directional antenna | says a pilot's radio is near, not where | **Built** (`rf/fhss.py`), tested on 24 held-out RC transmitters: finds 12; Bluetooth audio is a confuser (RESULTS § 8) |
| Camera + AI (visible) | ◐ | ◐ | ◐ | ◐ | ◐ (flies low: aim cameras along low approach routes) | bearing; position when two sensors cross (RESULTS § 10) | no | **Built**, evaluated on held-out Halmstad videos |
| Acoustic | ◐ | ◐ | ◐ | ◐ | ◐ | bearing with an array (`AcousticArrayDetector`, simulated accuracy in RESULTS § 9) | no | **Built**, evaluated; too many false alarms to stand alone |
| Radar | ● | ● | ● | ● | ● | yes | no | Input and fusion rules built (`dronedetect/radar/`, `POST /api/radar/plots`); not tested on a real radar |

Main points:

* **Cheap and certain for T1/T2.** Remote ID and DroneID give an ID, a position and the
  pilot's position, at kilometre ranges (forum reports, not verified here: Wi-Fi RID at
  about 8 km, DroneID at 10–20 km with good antennas). Receivers are cheap: an ESP32 Remote ID
  receiver costs about $8–15 in parts (ridfinder.com build guide). DroneID needs an SDR that
  samples at 50 MS/s. This is most of the practical value for a school or a stadium.
* **T3/T4 need a camera (and later radar).** Only the camera and microphone see a drone
  that is not transmitting an ID. Both are short range compared with RF (this repo has not
  measured range; the Halmstad data only labels distance bins), and both confuse birds,
  planes and noise with drones.
* **T5 (fiber) defeats every RF sensor, commercial ones included.** NATO, the UK and Israel
  have all asked industry for counters to fiber FPV drones, and the proposed detection is
  acoustic and optical ([drone-warfare.com](https://drone-warfare.com/counter-uas/electronic-warfare/)).
  In Ukrainian field tests, wind hurt acoustic sensors and rain hurt optical ones, while
  radar was barely affected ([mezha.ua](https://oboronka.mezha.ua/en/inzheneri-zasobi-proti-bezpilotnikiv-na-optovolokni-312791/)).
  In this system a T5 drone reaches ALERT through the camera (a track sustained ≥ 3 s, or
  camera and microphone agreeing) or, if the site has a radar, through the radar (a track the
  radar classifies as a drone, held ≥ 3 s inside the zone, or radar and camera agreeing).
  Three things help a site:
  * the fiber limits it: the drone tends to fly low so the fiber does not sag, and the
    fiber can snag ([rifleconfigurator](https://www.rifleconfigurator.com/articles/fiber-optic-drones));
    a Ukrainian brigade called fiber drones ineffective in dense urban settings (ISW, Oct
    2024, cited on [Wikipedia](https://en.wikipedia.org/wiki/Fiber_optic_drone));
  * the fiber leads back toward the pilot. That is information for the police; tracing or
    cutting it is not a job for site staff;
  * the parts are cheap and civilian: telecom fiber spools cost roughly $50–270
    ([dronetrader](https://blog.dronetrader.com/fiber-optic-drone-explained/)), and a 10 km
    fiber FPV was quoted at about $1,200 in Ukraine in May 2025 ([rifleconfigurator](https://www.rifleconfigurator.com/articles/fiber-optic-drones)).
    So do not assume it stays on the battlefield.

  The defence against T5 is cameras on low approach routes, thermal at night, and a small
  radar (see [RESEARCH.md § Gaps](RESEARCH.md#9-gaps-this-project-could-not-close)).
* No single sensor covers every class. That is why fusion only raises an ALERT from a
  non-cooperative sensor when the evidence is sustained, or when **two independent sensor
  types agree**.

## Alert levels (implemented in `dronedetect/fusion/engine.py`)

| Level | Raised when |
|---|---|
| INFO | Cooperative drone (RID/DroneID) seen, but outside the warning radius (default 1,000 m) |
| WARNING | Cooperative drone inside the warning radius · any camera detection · any acoustic detection · any drone-like radio link (FPV/RC control or video) · cooperative ID with no drone position fix · radar track inside the warning radius (or inside the zone but not yet held 3 s / not classified as a drone) |
| ALERT | Cooperative drone **inside the protected zone** polygon · drone declares emergency within the radius · camera track sustained ≥ 3 s with ≥ 60 % hit rate · radar track the radar classifies as a drone, held ≥ 3 s inside the zone · **two independent sensor types** on the same track within 10 s |

The FPV radio detector (`rf_spectrum`) alone can never cause an ALERT either: Bluetooth
audio links hop in the same way (docs/RESULTS.md § 8). Without a bearing it does not count as
an independent sensor for the two-sensor ALERT rule, because an omni receiver's hit joins
whatever other track is nearby; with a directional antenna whose bearing matched the track, it
counts.

The acoustic sensor alone can never cause an ALERT. That rule follows from its measured
false-alarm rate (see RESULTS).

A radar track that the radar itself classifies as a bird or an aircraft stays at INFO and
does not count as an independent sensor in the "two sensors agree" rule. The radar thresholds
(3 s in the zone, trust the radar's own class) are set by us, not taken from a standard; check
them against the chosen radar's false-alarm data before relying on them.

The ALERT for a cooperative drone in the zone is policy, not proof of intent. A legal
photographer with a permit will also trigger it. The operator ID shown at ALERT lets staff
check the flight with the operator or the police.

## Privacy (GDPR)

Remote ID and DroneID broadcast the **pilot's position**, which is personal data. The system:

* shows the pilot position rounded to 500 m, and hides the operator ID, **unless** the track
  is at ALERT;
* stores only alerts (not the raw stream), and deletes them after `retention_days` (default
  30), with a purge job running hourly;
* keeps raw video and audio on the sensor nodes. Only detections (bearing, confidence)
  leave a node;
* runs on-premises, with no cloud service.

A site still needs its own legal basis (usually legitimate interest, with a documented
balancing test) and signs for any camera. This repository does not replace that assessment.
