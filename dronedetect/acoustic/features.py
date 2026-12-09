"""Audio features for drone detection.

Multirotor sound is dominated by the blade-pass frequency and its harmonics: a
steady comb of spectral lines, typically ~100-400 Hz fundamental, that changes
slowly. Features per 1 s window:
  * log-mel band means and standard deviations (spectral envelope and its stability)
  * harmonic comb strength: peak of the autocorrelation of the log spectrum over
    frequency lags of 60-500 Hz (high for a harmonic comb, low for broadband noise)
  * spectral flatness and centroid statistics
"""
from __future__ import annotations

import numpy as np
import librosa

SR = 16000
WIN_S = 1.0
HOP_S = 0.5
N_MELS = 64
N_FFT = 2048
HOP = 256


def load_mono(path: str, sr: int = SR) -> np.ndarray:
    y, _ = librosa.load(path, sr=sr, mono=True)
    return y.astype(np.float32)


def _comb_strength(mag: np.ndarray, sr: int) -> np.ndarray:
    """Per-frame harmonic comb strength from the magnitude spectrum (freq x time)."""
    hz_per_bin = sr / N_FFT
    lo, hi = int(60 / hz_per_bin), int(500 / hz_per_bin)
    band = mag[: int(4000 / hz_per_bin)]
    logs = np.log1p(band * 100)
    logs = logs - logs.mean(axis=0, keepdims=True)
    out = np.zeros(logs.shape[1], dtype=np.float32)
    denom = (logs ** 2).sum(axis=0) + 1e-9
    for lag in range(lo, hi + 1):
        r = (logs[lag:] * logs[:-lag]).sum(axis=0) / denom
        out = np.maximum(out, r)
    return out


def window_features(y: np.ndarray, sr: int = SR) -> np.ndarray:
    """Return an array (n_windows, n_features). Short signals give one padded window."""
    win = int(WIN_S * sr)
    hop = int(HOP_S * sr)
    if len(y) < win:
        y = np.pad(y, (0, win - len(y)))
    stft = np.abs(librosa.stft(y, n_fft=N_FFT, hop_length=HOP))
    mel = librosa.feature.melspectrogram(S=stft ** 2, sr=sr, n_mels=N_MELS, fmax=8000)
    logmel = librosa.power_to_db(mel + 1e-10)
    flat = librosa.feature.spectral_flatness(S=stft)[0]
    cent = librosa.feature.spectral_centroid(S=stft, sr=sr)[0] / (sr / 2)
    comb = _comb_strength(stft, sr)
    rms = librosa.feature.rms(S=stft)[0]

    frames_per_win = int(win / HOP)
    frames_per_hop = int(hop / HOP)
    feats = []
    n_frames = logmel.shape[1]
    for start in range(0, max(1, n_frames - frames_per_win + 1), frames_per_hop):
        sl = slice(start, start + frames_per_win)
        lm = logmel[:, sl]
        lm_norm = lm - lm.mean()  # loudness-invariant envelope
        feats.append(np.concatenate([
            lm_norm.mean(axis=1),
            lm.std(axis=1),
            [flat[sl].mean(), flat[sl].std(), cent[sl].mean(), cent[sl].std(),
             comb[sl].mean(), comb[sl].max(), np.percentile(comb[sl], 75),
             np.log10(rms[sl].mean() + 1e-9)],
        ]))
    return np.asarray(feats, dtype=np.float32)
