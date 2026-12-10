"""Synthetic 2.4 GHz radio scenes for testing the FHSS detector (fhss.py).

These are simplified models, not recordings. They are used for unit tests and to measure how
often common non-drone radios that also hop (Bluetooth Low Energy, Bluetooth Classic) would be
mistaken for a drone remote control. Results from them are always reported as synthetic.

All signals are complex baseband at `fs` around a centre frequency, in white noise of unit power
per sample. Bursts are continuous-phase 2-FSK (a stand-in for GFSK) with the given symbol rate
and deviation; `snr_db` is burst power over noise power within 1 MHz.
"""
from __future__ import annotations

import numpy as np

FS = 100e6


def _noise(n, rng):
    return ((rng.standard_normal(n) + 1j * rng.standard_normal(n)) / np.sqrt(2)).astype(np.complex64)


def _add_burst(x, t0, dur, f_hz, rng, fs=FS, sym_rate=1e6, dev_hz=250e3, snr_db=20.0):
    i0, n = int(t0 * fs), int(dur * fs)
    if i0 >= len(x) or n <= 0:
        return
    n = min(n, len(x) - i0)
    sps = max(1, int(fs / sym_rate))
    bits = rng.integers(0, 2, n // sps + 1) * 2 - 1
    freq = f_hz + dev_hz * np.repeat(bits, sps)[:n]
    phase = 2 * np.pi * np.cumsum(freq) / fs
    amp = np.sqrt(10 ** (snr_db / 10) * 1e6 / fs)  # power ratio within 1 MHz
    x[i0:i0 + n] += (amp * np.exp(1j * phase)).astype(np.complex64)


def rc_fhss(seconds=0.2, period_s=4e-3, burst_s=1.0e-3, n_channels=16, span_hz=60e6, snr_db=20.0,
            seed=0, fs=FS):
    """A drone remote control: one packet every period_s on a pseudo-random channel."""
    rng = np.random.default_rng(seed)
    x = _noise(int(seconds * fs), rng)
    chans = np.linspace(-span_hz / 2, span_hz / 2, n_channels)
    t = rng.uniform(0, period_s)
    while t < seconds:
        _add_burst(x, t, burst_s, rng.choice(chans), rng, fs=fs, snr_db=snr_db)
        t += period_s
    return x


def ble_connection(seconds=0.2, interval_s=7.5e-3, payload_bytes=(10, 41), snr_db=20.0, seed=0,
                   advertising=True, fs=FS):
    """BLE 1M connection: each connection event is a central packet, 150 us gap, peripheral reply,
    on the next data channel (channel selection #1, hop 5..16 over 37 channels, 2 MHz apart)."""
    rng = np.random.default_rng(seed)
    x = _noise(int(seconds * fs), rng)
    data_ch = [2404e6 + 2e6 * k for k in range(37) if k != 11]  # 37 data channels, skip 2426 (adv 38)
    data_ch = np.array(data_ch[:37]) - 2440e6
    hop, ch = int(rng.integers(5, 17)), int(rng.integers(0, 37))
    t = rng.uniform(0, interval_s)
    while t < seconds:
        f = data_ch[ch % len(data_ch)]
        d1 = (80 + 8 * rng.integers(payload_bytes[0], payload_bytes[1] + 1)) * 1e-6
        _add_burst(x, t, d1, f, rng, fs=fs, snr_db=snr_db)
        _add_burst(x, t + d1 + 150e-6, 80e-6, f, rng, fs=fs, snr_db=snr_db - 3)
        ch = (ch + hop) % 37
        t += interval_s
    if advertising:
        t = rng.uniform(0, 0.1)
        while t < seconds:
            for k, f in enumerate((2402e6, 2426e6, 2480e6)):
                _add_burst(x, t + k * 0.4e-3, 0.3e-3, f - 2440e6, rng, fs=fs, snr_db=snr_db)
            t += 0.1 + rng.uniform(0, 0.01)
    return x


def bt_classic(seconds=0.2, mode="dh1", snr_db=20.0, seed=0, fs=FS):
    """Bluetooth BR/EDR ACL link, 79 channels 1 MHz apart, 625 us slots, new channel per packet.
    mode "dh1": both sides send a 1-slot packet in every slot pair (busy data link).
    mode "dh5": central sends 5-slot packets (2.87 ms), peripheral answers with a short NULL
    (audio streaming)."""
    rng = np.random.default_rng(seed)
    x = _noise(int(seconds * fs), rng)
    chans = 2402e6 + 1e6 * np.arange(79) - 2440e6
    slot = 625e-6
    t = 0.0
    while t < seconds:
        if mode == "dh1":
            _add_burst(x, t, 366e-6, rng.choice(chans), rng, fs=fs, snr_db=snr_db)
            _add_burst(x, t + slot, 366e-6, rng.choice(chans), rng, fs=fs, snr_db=snr_db)
            t += 2 * slot
        else:
            _add_burst(x, t, 2870e-6, rng.choice(chans), rng, fs=fs, snr_db=snr_db)
            _add_burst(x, t + 5 * slot, 126e-6, rng.choice(chans), rng, fs=fs, snr_db=snr_db)
            t += 6 * slot
    return x


def wideband(seconds=0.2, bw_hz=20e6, duty=1.0, frame_s=4e-3, snr_db=15.0, seed=0, fs=FS):
    """A wide video-like signal: band-limited noise, on for `duty` of every frame."""
    rng = np.random.default_rng(seed)
    n = int(seconds * fs)
    x = _noise(n, rng)
    s = np.fft.fft(_noise(n, rng))
    f = np.fft.fftfreq(n, 1 / fs)
    s[np.abs(f - 10e6) > bw_hz / 2] = 0
    sig = np.fft.ifft(s)
    sig *= np.sqrt(10 ** (snr_db / 10) * bw_hz / fs) / (np.std(sig) + 1e-12)
    t = np.arange(n) / fs
    gate = (t % frame_s) < duty * frame_s
    return (x + sig * gate).astype(np.complex64)
