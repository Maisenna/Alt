"""Find drone radio links in a power spectrogram: FHSS remote-control uplinks and video downlinks.

Why: FPV and DIY drones do not send Remote ID or DJI DroneID. What they cannot hide is the
radio: a remote control that hops between narrow channels at a fixed packet rate
(ExpressLRS, Crossfire, FrSky, FlySky, Futaba ... ) and, for most drones, a wide video signal.
The remote control is in the pilot's hands, so this also says a pilot is nearby.

Method (classical signal processing, no training data needed; after Kaplan et al. 2020,
"FHSS-type drone controller detection at 2.4 GHz: an STFT approach", arXiv 2003.03614):
  1. Noise floor per frequency bin (20th percentile over time), capped near the band-wide
     floor so an always-on signal does not raise its own floor.
  2. Bursts = connected time-frequency regions more than `thr_db` above the floor.
  3. Narrow bursts (control-link shaped) are grouped by similar bandwidth and duration.
     A group is a hopping control link when its start times follow one fixed period
     (most gaps are a whole number of periods), it uses several distinct frequencies,
     and it is present through most of the window.
  4. Wide bursts (>= 8 MHz) that are on most of the time or repeat at a fixed period are a
     video-link candidate.

Limits, stated plainly: Bluetooth Low Energy connections also hop at a fixed interval and look
very similar; a hit here is evidence of a drone-like radio link, not proof of a drone. The
fusion engine therefore treats this sensor like the microphone: alone it raises at most a
WARNING. Measured detection and false-alarm rates are in docs/RESULTS.md.
"""
from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np
from scipy import ndimage

NARROW_BW_HZ = (100e3, 6e6)
NARROW_DUR_S = (50e-6, 10e-3)
WIDE_BW_HZ = 8e6
PERIOD_S = (0.5e-3, 40e-3)


@dataclass
class Burst:
    t0: float
    t1: float
    f_lo: float
    f_hi: float
    snr_db: float

    @property
    def dur(self):
        return self.t1 - self.t0

    @property
    def bw(self):
        return self.f_hi - self.f_lo

    @property
    def fc(self):
        return (self.f_lo + self.f_hi) / 2


@dataclass
class LinkFinding:
    kind: str  # "fhss_control" | "video"
    confidence: float
    period_s: float | None = None
    n_bursts: int = 0
    n_freqs: int = 0
    bw_hz: float = 0.0
    burst_s: float = 0.0
    duty: float = 0.0
    f_center_hz: float = 0.0
    details: dict = field(default_factory=dict)


def noise_floor(db: np.ndarray, cap_db: float = 3.0) -> np.ndarray:
    per_bin = np.percentile(db, 20, axis=0)
    return np.minimum(per_bin, np.median(per_bin) + cap_db)


def find_bursts(db: np.ndarray, bin_hz: float, frame_s: float, thr_db: float = 8.0,
                f_offset_hz: float = 0.0) -> list[Burst]:
    """db: (time, freq) power in dB. Frequencies are bin centres relative to f_offset_hz."""
    floor = noise_floor(db)
    excess = db - floor[None, :]
    mask = ndimage.binary_closing(excess > thr_db, structure=np.ones((1, 3)))  # bridge 1-bin notches
    lab, n = ndimage.label(mask)
    out = []
    nf = db.shape[1]
    for k, sl in enumerate(ndimage.find_objects(lab), start=1):
        if sl is None:
            continue
        ts, fs = sl
        if (ts.stop - ts.start) * (fs.stop - fs.start) < 2:
            continue
        region = excess[sl][lab[sl] == k]
        out.append(Burst(t0=ts.start * frame_s, t1=ts.stop * frame_s,
                         f_lo=f_offset_hz + (fs.start - nf / 2) * bin_hz,
                         f_hi=f_offset_hz + (fs.stop - nf / 2) * bin_hz,
                         snr_db=float(np.percentile(region, 90))))
    return out


def _period(onsets: np.ndarray, tol: float = 0.08):
    """Best fixed period for an onset train: share of gaps that are 1..4 whole periods."""
    gaps = np.diff(np.sort(onsets))
    gaps = gaps[gaps > 0]
    if len(gaps) < 4:
        return None, 0.0
    cands = np.unique(np.round(gaps[(gaps >= PERIOD_S[0]) & (gaps <= PERIOD_S[1])], 5))
    if len(cands) == 0:
        return None, 0.0
    scores = []
    for p in cands:
        r = gaps / p
        k = np.round(r)
        scores.append(float(((k >= 1) & (k <= 4) & (np.abs(r - k) <= tol * np.maximum(k, 1))).mean()))
    scores = np.array(scores)
    # p/2 explains a train with period p equally well: take the largest period near the best score
    ok = scores >= scores.max() - 0.02
    best_p, best_s = float(cands[ok].max()), float(scores[ok][np.argmax(cands[ok])])
    return best_p, best_s


def _groups(bursts: list[Burst], rel: float = 0.35) -> list[list[Burst]]:
    rest = sorted(bursts, key=lambda b: (b.bw, b.dur))
    groups = []
    while rest:
        seed = rest[0]
        g = [b for b in rest if abs(b.bw - seed.bw) <= rel * seed.bw + 1e5 and abs(b.dur - seed.dur) <= rel * seed.dur + 1e-4]
        groups.append(g)
        ids = {id(b) for b in g}
        rest = [b for b in rest if id(b) not in ids]
    return groups


def analyse(db: np.ndarray, bin_hz: float, frame_s: float, f_offset_hz: float = 0.0,
            thr_db: float = 10.0, min_period_score: float = 0.95, min_freqs: int = 3,
            min_presence: float = 0.5) -> list[LinkFinding]:
    """Analyse one window of spectrogram (time x freq, dB). Returns the links found.
    Defaults were chosen on the development split of scripts/eval_rf_fhss.py: the strictest
    timing that gave zero hits on the development background recordings."""
    span = db.shape[0] * frame_s
    bursts = find_bursts(db, bin_hz, frame_s, thr_db, f_offset_hz)
    found: list[LinkFinding] = []

    narrow = [b for b in bursts if NARROW_BW_HZ[0] <= b.bw <= NARROW_BW_HZ[1] and NARROW_DUR_S[0] <= b.dur <= NARROW_DUR_S[1]]
    for g in _groups(narrow):
        if len(g) < 6:
            continue
        onsets = np.array([b.t0 for b in g])
        p, score = _period(onsets)
        if p is None:
            continue
        freqs = np.unique(np.round(np.array([b.fc for b in g]) / 1e6 * 2) / 2)
        presence = min(1.0, (onsets.max() - onsets.min() + p) / span)
        if score >= min_period_score and len(freqs) >= min_freqs and presence >= min_presence:
            conf = float(np.clip(0.4 + 0.3 * (score - min_period_score) / max(1e-3, 1 - min_period_score)
                                 + 0.2 * min(1.0, len(freqs) / 8) + 0.1 * presence, 0, 0.9))
            found.append(LinkFinding("fhss_control", conf, period_s=p, n_bursts=len(g), n_freqs=len(freqs),
                                     bw_hz=float(np.median([b.bw for b in g])), burst_s=float(np.median([b.dur for b in g])),
                                     f_center_hz=float(np.median([b.fc for b in g])),
                                     details={"period_score": round(score, 3), "presence": round(presence, 3)}))

    wide = [b for b in bursts if b.bw >= WIDE_BW_HZ]
    if wide:
        on = np.zeros(db.shape[0], dtype=bool)
        for b in wide:
            on[int(round(b.t0 / frame_s)):int(round(b.t1 / frame_s))] = True
        duty = float(on.mean())
        p, score = _period(np.array([b.t0 for b in wide])) if len(wide) >= 6 else (None, 0.0)
        if duty >= 0.8 or (score >= 0.8 and duty >= 0.2):
            found.append(LinkFinding("video", float(np.clip(0.3 + 0.4 * duty + 0.2 * score, 0, 0.85)),
                                     period_s=p, n_bursts=len(wide), duty=duty,
                                     bw_hz=float(np.median([b.bw for b in wide])),
                                     f_center_hz=float(np.median([b.fc for b in wide])),
                                     details={"period_score": round(score, 3)}))
    return sorted(found, key=lambda x: -x.confidence)


def spectrogram_db(iq: np.ndarray, nfft: int = 1024, avg: int = 8) -> np.ndarray:
    """Complex baseband -> (time, freq) power in dB, centred (fftshift). Same as fetch_rfuav.py."""
    n = (len(iq) // (nfft * avg)) * nfft * avg
    x = iq[:n].reshape(-1, avg, nfft) * np.hanning(nfft)
    p = (np.abs(np.fft.fft(x, axis=2)) ** 2).mean(axis=1)
    return 10 * np.log10(np.fft.fftshift(p, axes=1) + 1e-20)
