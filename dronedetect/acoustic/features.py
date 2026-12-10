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


# ---------------------------------------------------------------------------
# Rotor-line features (v2). A multirotor's blade-pass frequency f0 (about 60-500 Hz)
# produces lines at f0, 2 f0, 3 f0 ... that move slowly as the motors change speed.
# Rain, flushing, brushing and vacuum cleaners - the worst ESC-50 false alarms in
# docs/RESULTS.md - are broadband: no comb, or a comb whose f0 jumps around.
ROTOR_NFFT = 4096
ROTOR_F0 = (60.0, 500.0)
ROTOR_HARMONICS = 6


def _rotor_track(y: np.ndarray, sr: int = SR):
    """Per frame: best f0 (Hz) and harmonicity (harmonic-sum z-score over f0 candidates)."""
    mag = np.abs(librosa.stft(y, n_fft=ROTOR_NFFT, hop_length=HOP))
    hz = sr / ROTOR_NFFT
    logs = np.log1p(mag[: int(4000 / hz)] * 100)
    # whiten each frame against its own smooth envelope so loud low rumble does not win
    from scipy.ndimage import uniform_filter1d
    white = logs - uniform_filter1d(logs, size=int(80 / hz), axis=0)
    f0s = np.arange(ROTOR_F0[0], ROTOR_F0[1], hz / 2)
    score = np.zeros((len(f0s), white.shape[1]), dtype=np.float32)
    for i, f0 in enumerate(f0s):
        idx = np.round(f0 * np.arange(1, ROTOR_HARMONICS + 1) / hz).astype(int)
        idx = idx[idx < white.shape[0]]
        score[i] = white[idx].mean(axis=0)
    best = score.argmax(axis=0)
    mu, sd = score.mean(axis=0), score.std(axis=0) + 1e-6
    return f0s[best], (score.max(axis=0) - mu) / sd


def window_features_v2(y: np.ndarray, sr: int = SR) -> np.ndarray:
    """v1 features plus rotor-line features per window:
    harmonicity median and 25th percentile, f0 stability (median absolute step between frames,
    in semitones), share of frames whose f0 is within half a semitone of the window median."""
    base = window_features(y, sr)
    win = int(WIN_S * sr)
    if len(y) < win:
        y = np.pad(y, (0, win - len(y)))
    f0, harm = _rotor_track(y, sr)
    frames_per_win, frames_per_hop = int(win / HOP), int(HOP_S * sr / HOP)
    rows = []
    for k, start in enumerate(range(0, max(1, len(f0) - frames_per_win + 1), frames_per_hop)):
        if k >= len(base):
            break
        sl = slice(start, start + frames_per_win)
        st = 12 * np.log2(f0[sl])
        rows.append([np.median(harm[sl]), np.percentile(harm[sl], 25),
                     np.median(np.abs(np.diff(st))) if len(st) > 1 else 0.0,
                     np.mean(np.abs(st - np.median(st)) <= 0.5)])
    rot = np.asarray(rows, dtype=np.float32)
    n = min(len(base), len(rot))
    return np.concatenate([base[:n], rot[:n]], axis=1)
