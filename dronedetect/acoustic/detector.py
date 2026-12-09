"""Acoustic drone detector: per-window classifier plus k-of-n smoothing.

Alarm logic: a window is positive when p(drone) >= threshold; an alarm is raised
when at least K of the last N windows are positive. This trades a little latency
for far fewer false alarms, which is what an operator needs.
"""
from __future__ import annotations

import pickle
from collections import deque
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from ..core import Detection
from .features import HOP_S, SR, window_features


def make_model(kind: str = "hgb"):
    if kind == "logreg":
        return make_pipeline(StandardScaler(), LogisticRegression(max_iter=2000, C=0.5, class_weight="balanced"))
    return HistGradientBoostingClassifier(max_iter=300, learning_rate=0.05, max_leaf_nodes=15,
                                          l2_regularization=1.0, class_weight="balanced", random_state=0)


class InputGate:
    """Refuse to classify windows unlike anything seen in training.

    * energy floor: windows quieter than the 1st percentile of training windows
      (a drone near the microphone is never silent). Mic-gain dependent: re-fit per site.
    * out-of-distribution: Mahalanobis distance (on standardised, PCA-reduced features)
      above the 99.5th percentile of training windows.
    Both limits come from training data only.
    """

    RMS_IDX = -1  # last feature is log10 RMS

    def __init__(self, X: np.ndarray, n_components: int = 20, q_energy: float = 1.0, q_ood: float = 99.5):
        from sklearn.decomposition import PCA
        self.mu = X.mean(0)
        self.sd = X.std(0) + 1e-6
        Z = (X - self.mu) / self.sd
        self.pca = PCA(n_components=n_components, whiten=True, random_state=0).fit(Z)
        d = self._dist(X)
        self.ood_limit = float(np.percentile(d, q_ood))
        self.energy_floor = float(np.percentile(X[:, self.RMS_IDX], q_energy))

    def _dist(self, X):
        return np.sqrt((self.pca.transform((X - self.mu) / self.sd) ** 2).sum(1))

    def accept(self, X: np.ndarray) -> np.ndarray:
        return (X[:, self.RMS_IDX] >= self.energy_floor) & (self._dist(X) <= self.ood_limit)


@dataclass
class AcousticModel:
    model: object
    threshold: float
    k: int
    n: int
    meta: dict = field(default_factory=dict)
    gate: InputGate | None = None

    def predict_windows(self, X: np.ndarray) -> np.ndarray:
        p = self.model.predict_proba(X)[:, 1]
        if self.gate is not None:
            p = np.where(self.gate.accept(X), p, 0.0)
        return p

    def save(self, path: str | Path):
        Path(path).write_bytes(pickle.dumps(self))

    @staticmethod
    def load(path: str | Path) -> "AcousticModel":
        # Only load model files you built yourself: pickle runs code on load.
        return pickle.loads(Path(path).read_bytes())

    def window_probs(self, y: np.ndarray, sr: int = SR) -> np.ndarray:
        return self.predict_windows(window_features(y, sr))


def smooth_alarms(probs: np.ndarray, threshold: float, k: int, n: int) -> np.ndarray:
    hits = (probs >= threshold).astype(int)
    out = np.zeros_like(hits)
    for i in range(len(hits)):
        out[i] = int(hits[max(0, i - n + 1): i + 1].sum() >= k)
    return out


class AcousticDetector:
    """Streaming wrapper: feed audio blocks, get Detections when the k-of-n rule fires."""

    def __init__(self, model: AcousticModel, sensor_id: str, bearing_deg: float | None = None):
        self.m = model
        self.sensor_id = sensor_id
        self.bearing_deg = bearing_deg
        self._buf = np.zeros(0, dtype=np.float32)
        self._hits: deque[int] = deque(maxlen=model.n)

    def feed(self, block: np.ndarray, t_end: float) -> list[Detection]:
        self._buf = np.concatenate([self._buf, block.astype(np.float32)])
        win = int(SR * 1.0)
        hop = int(SR * HOP_S)
        out = []
        while len(self._buf) >= win:
            p = float(self.m.window_probs(self._buf[:win])[0])
            self._hits.append(int(p >= self.m.threshold))
            if sum(self._hits) >= self.m.k:
                out.append(Detection(sensor_id=self.sensor_id, sensor_type="acoustic", t=t_end,
                                     confidence=p, bearing_deg=self.bearing_deg,
                                     extra={"p_window": p, "k_of_n": f"{sum(self._hits)}/{self.m.n}"}))
            self._buf = self._buf[hop:]
        return out
