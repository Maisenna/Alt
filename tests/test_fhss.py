"""FHSS / video-link detector on synthetic scenes (dronedetect/rf/synth.py)."""
import pytest

from dronedetect.rf import synth
from dronedetect.rf.fhss import analyse, spectrogram_db

BIN, ROW = 100e6 / 1024, 1024 * 8 / 100e6


def kinds(iq):
    return {f.kind: f for f in analyse(spectrogram_db(iq), BIN, ROW)}


def test_hopping_remote_control_is_found_with_its_period():
    k = kinds(synth.rc_fhss(period_s=4e-3, seed=1))
    assert "fhss_control" in k
    f = k["fhss_control"]
    assert f.period_s == pytest.approx(4e-3, rel=0.05)
    assert f.n_freqs >= 8
    assert f.confidence <= 0.9


def test_noise_alone_gives_nothing():
    assert kinds(synth.wideband(snr_db=-100, seed=2)) == {}


def test_slow_ble_connection_is_not_a_control_link():
    # 100 ms connection interval is outside the hop periods drone links use
    assert "fhss_control" not in kinds(synth.ble_connection(interval_s=0.1, seed=3))


def test_continuous_wideband_signal_is_a_video_candidate():
    k = kinds(synth.wideband(bw_hz=20e6, duty=1.0, seed=4))
    assert "video" in k and "fhss_control" not in k
    assert k["video"].bw_hz > 15e6


def test_weak_remote_control_is_missed_rather_than_guessed():
    assert "fhss_control" not in kinds(synth.rc_fhss(snr_db=0.0, seed=5))


def test_live_node_needs_two_of_three_windows_and_labels_the_link():
    from dronedetect.rf.fhss_live import FhssNode
    node = FhssNode("sdr-1", 100e6, 2440e6)
    iq = synth.rc_fhss(seconds=0.61, seed=6)
    first = node.feed(iq[: int(0.2 * 100e6) + 10], t_end=0.2)
    assert first == []  # one window is not enough
    rest = node.feed(iq[int(0.2 * 100e6) + 10:], t_end=0.61)
    assert rest and all(d.sensor_type == "rf_spectrum" and d.label == "fpv_control" for d in rest)
    assert rest[0].bearing_deg is None
