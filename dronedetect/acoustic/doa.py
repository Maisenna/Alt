"""Direction of arrival (bearing) from a microphone array.

Method: steered-response power with phase transform (SRP-PHAT; DiBiase 2000), the
standard robust choice for reverberant, noisy outdoor arrays. For every microphone pair
the cross-spectrum is whitened (PHAT, so every frequency counts equally and loud low
rumble does not dominate), restricted to the band where multirotors are loud, and summed
over a grid of candidate directions using the far-field delay each direction implies.
The best direction is the bearing; the peak's sharpness gives a confidence.

Rotor-line mask (estimate_rotor; EVALUATED, DID NOT HELP, NOT USED by AcousticArrayDetector:
usable lines were found in only about a third of real drone clips, and against a loud
interferer it did no better than plain SRP-PHAT; docs/results/acoustic_doa.json): a multirotor's sound is a set of narrow lines at multiples
of the blade-pass frequency. When another loud sound (a crowd, a PA speaker, traffic) comes
from a different direction, plain SRP-PHAT often points at it, because PHAT gives every
frequency the same weight. estimate_rotor first finds the blade-pass frequency f0
(features._rotor_track, harmonic sum over 60-500 Hz) and then runs SRP-PHAT only on the
frequency bins near k * f0, each weighted by how far it stands above the local spectral floor,
so sound that is not on the drone's lines mostly drops out.

Coordinates: microphone positions in metres in the array frame, x = east, y = north,
z = up. Azimuth is degrees clockwise from north (the array's "north" is its own heading:
add the mounting heading from the site config to get a true bearing).
"""
from __future__ import annotations

from dataclasses import dataclass
from itertools import combinations

import numpy as np

SPEED_OF_SOUND = 343.0  # m/s at about 20 C
LINE_MIN_EXCESS = 2.0  # a rotor line must stand 3 dB above the local spectral floor
MIN_LINE_BINS = 4.0  # fewer weighted line bins than this: no usable lines, use plain SRP-PHAT


def unit_vector(az_deg: np.ndarray, el_deg: np.ndarray) -> np.ndarray:
    az, el = np.radians(az_deg), np.radians(el_deg)
    return np.stack([np.cos(el) * np.sin(az), np.cos(el) * np.cos(az), np.sin(el)], axis=-1)


@dataclass
class DoaResult:
    azimuth_deg: float
    elevation_deg: float
    peak_ratio: float  # best grid power / median grid power; ~1 means no clear direction
    method: str = "plain"  # "plain" or "rotor_lines"


class SrpPhat:
    def __init__(self, mic_xyz, sr: int, band_hz=(200.0, 4000.0), n_fft: int = 2048,
                 az_step: float = 2.0, el_values=(0.0, 15.0, 30.0, 45.0, 60.0)):
        self.mics = np.asarray(mic_xyz, dtype=float)
        if self.mics.ndim != 2 or self.mics.shape[1] != 3 or len(self.mics) < 2:
            raise ValueError("mic_xyz must be (n_mics >= 2, 3)")
        self.sr, self.n_fft = sr, n_fft
        freqs = np.fft.rfftfreq(n_fft, 1 / sr)
        self.band = (freqs >= band_hz[0]) & (freqs <= band_hz[1])
        self.freqs = freqs[self.band]
        self.pairs = list(combinations(range(len(self.mics)), 2))
        az = np.arange(0.0, 360.0, az_step)
        el = np.asarray(el_values, dtype=float)
        self.grid_az, self.grid_el = [g.ravel() for g in np.meshgrid(az, el, indexing="ij")]
        u = unit_vector(self.grid_az, self.grid_el)  # (G, 3), direction towards the source
        # far field: a wave from direction u reaches mic m earlier by (m . u) / c
        tau = np.stack([(self.mics[j] - self.mics[i]) @ u.T / SPEED_OF_SOUND for i, j in self.pairs])  # (P, G)
        self.steer = np.exp(-2j * np.pi * self.freqs[None, :, None] * tau[:, None, :])  # (P, F, G)

    def _spectra(self, frames: np.ndarray) -> np.ndarray:
        x = np.asarray(frames, dtype=float)
        n = (x.shape[1] // self.n_fft) * self.n_fft
        if n == 0:
            raise ValueError("need at least n_fft samples")
        blocks = x[:, :n].reshape(len(x), -1, self.n_fft) * np.hanning(self.n_fft)
        return np.fft.rfft(blocks, axis=2)[:, :, self.band]  # (M, B, F)

    def _steered(self, X: np.ndarray, weights: np.ndarray | None = None) -> np.ndarray:
        power = np.zeros(len(self.grid_az))
        for p, (i, j) in enumerate(self.pairs):
            # mic m hears the wave lead_m = (m . u) / c early, so X_j X_i* ~ exp(+2pi f tau_true);
            # multiplying by steer = exp(-2pi f tau) cancels the phase when tau == tau_true
            cs = (X[j] * np.conj(X[i])).mean(axis=0)  # averaged over blocks, (F,)
            cs = cs / (np.abs(cs) + 1e-12)
            if weights is not None:
                cs = cs * weights
            power += np.real(self.steer[p].T @ cs)
        return power

    def power_map(self, frames: np.ndarray, weights: np.ndarray | None = None) -> np.ndarray:
        """frames: (n_mics, n_samples). Returns steered power per grid direction.
        weights: optional per-frequency weight over the band bins (self.freqs)."""
        return self._steered(self._spectra(frames), weights)

    def line_weights(self, X: np.ndarray) -> np.ndarray:
        """Per bin: 1 - LINE_MIN_EXCESS * floor / power, clipped to 0..1, where floor is the
        median over about 80 Hz. Zero unless the bin stands 3 dB above its surroundings."""
        from scipy.ndimage import median_filter
        auto = (np.abs(X) ** 2).mean(axis=(0, 1))
        floor = median_filter(auto, size=max(3, int(round(80.0 / (self.sr / self.n_fft)))), mode="nearest")
        return np.clip(1.0 - LINE_MIN_EXCESS * floor / (auto + 1e-30), 0.0, 1.0)

    def rotor_weights(self, f0_hz: float, rel_width: float = 0.03, min_width_hz: float = 12.0) -> np.ndarray:
        """1 on bins within +-max(rel_width * k * f0, min_width_hz) of a harmonic k * f0, else 0.
        The width allows for the four motors turning at slightly different speeds."""
        k = np.maximum(1, np.round(self.freqs / f0_hz))
        width = np.maximum(rel_width * k * f0_hz, min_width_hz)
        return (np.abs(self.freqs - k * f0_hz) <= width).astype(float)

    def estimate_rotor(self, frames: np.ndarray, f0_hz: float | None = None) -> tuple[DoaResult, float]:
        """SRP-PHAT on the rotor lines only. Returns (result, f0 used). Falls back to plain
        SRP-PHAT (result.method == "plain") when fewer than MIN_LINE_BINS bins carry a line."""
        if f0_hz is None:
            from .features import _rotor_track
            f0, harm = _rotor_track(np.asarray(frames, dtype=np.float32).mean(axis=0), self.sr)
            good = harm >= np.median(harm)
            f0_hz = float(np.median(f0[good])) if np.any(good) else float(np.median(f0))
        X = self._spectra(frames)
        w = self.rotor_weights(f0_hz) * self.line_weights(X)
        if w.sum() < MIN_LINE_BINS:
            return self._result(self._steered(X), "plain"), f0_hz
        return self._result(self._steered(X, w), "rotor_lines"), f0_hz

    def estimate(self, frames: np.ndarray) -> DoaResult:
        return self._result(self.power_map(frames))

    def _result(self, pm: np.ndarray, method: str = "plain") -> DoaResult:
        k = int(np.argmax(pm))
        floor = float(np.median(pm - pm.min())) + 1e-9
        return DoaResult(float(self.grid_az[k]), float(self.grid_el[k]), float((pm[k] - pm.min()) / floor), method)


def circular_array(n: int, radius_m: float, z: float = 0.0) -> np.ndarray:
    a = 2 * np.pi * np.arange(n) / n
    return np.stack([radius_m * np.sin(a), radius_m * np.cos(a), np.full(n, z)], axis=1)


def delay_signal(y: np.ndarray, delay_s: float, sr: int) -> np.ndarray:
    """Fractional delay by a phase ramp (circular, so pad the input)."""
    n = len(y)
    f = np.fft.rfftfreq(n, 1 / sr)
    return np.fft.irfft(np.fft.rfft(y) * np.exp(-2j * np.pi * f * delay_s), n)


def simulate_far_field(source: np.ndarray, mic_xyz, az_deg: float, el_deg: float, sr: int) -> np.ndarray:
    """Plane wave from (az, el) on each microphone. Used by tests and the evaluation script."""
    u = unit_vector(np.array(az_deg), np.array(el_deg))
    mics = np.asarray(mic_xyz, dtype=float)
    lead = mics @ u / SPEED_OF_SOUND  # seconds earlier than at the array centre
    return np.stack([delay_signal(source, -t, sr) for t in lead])
