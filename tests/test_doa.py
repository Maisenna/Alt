import numpy as np

from dronedetect.acoustic.doa import SrpPhat, circular_array, simulate_far_field

SR = 16000


def _err(a, b):
    return abs((a - b + 180) % 360 - 180)


def test_srp_phat_finds_plane_wave_direction():
    rng = np.random.default_rng(1)
    src = rng.normal(size=SR)
    for geom in (circular_array(6, 0.0463), circular_array(4, 0.35)):
        est = SrpPhat(geom, SR)
        for az, el in [(10, 0), (135, 30), (250, 15), (355, 45)]:
            x = simulate_far_field(src, geom, az, el, SR) + rng.normal(scale=0.2, size=(len(geom), SR))
            r = est.estimate(x)
            assert _err(r.azimuth_deg, az) <= 4, (geom.shape, az, r)


def test_diffuse_noise_has_no_clear_peak():
    rng = np.random.default_rng(2)
    geom = circular_array(4, 0.35)
    est = SrpPhat(geom, SR)
    directional = est.estimate(simulate_far_field(rng.normal(size=SR), geom, 60, 0, SR)).peak_ratio
    diffuse = est.estimate(rng.normal(size=(4, SR))).peak_ratio
    assert directional > 2 * diffuse


def _rotor_sound(f0, seconds=1.0, harmonics=6, seed=0):
    rng = np.random.default_rng(seed)
    t = np.arange(int(SR * seconds)) / SR
    y = sum(np.sin(2 * np.pi * k * f0 * t + rng.uniform(0, 6.3)) / k for k in range(1, harmonics + 1))
    return y / y.std()


def test_rotor_mask_ignores_louder_broadband_sound_from_elsewhere():
    rng = np.random.default_rng(3)
    geom = circular_array(4, 0.35)
    est = SrpPhat(geom, SR)
    drone = simulate_far_field(_rotor_sound(180.0), geom, 70, 20, SR)
    crowd = simulate_far_field(rng.normal(size=SR) * 2.0, geom, 250, 0, SR)  # +6 dB, other side
    x = drone + crowd + rng.normal(scale=0.3, size=(4, SR))
    assert _err(est.estimate(x).azimuth_deg, 70) > 90  # plain SRP-PHAT follows the louder sound
    res, f0 = est.estimate_rotor(x)
    assert abs(f0 - 180.0) < 6
    assert _err(res.azimuth_deg, 70) <= 5


class _AlwaysDrone:
    threshold, k, n = 0.5, 1, 1

    def window_probs(self, y):
        return np.array([0.9])


def test_array_detector_sends_true_bearing_and_withholds_vague_ones():
    from dronedetect.acoustic.detector import AcousticArrayDetector
    geom = circular_array(4, 0.35)
    det = AcousticArrayDetector(_AlwaysDrone(), "mic-1", geom, heading_deg=90.0)
    rng = np.random.default_rng(4)
    x = simulate_far_field(rng.normal(size=SR), geom, 30, 10, SR) + rng.normal(scale=0.3, size=(4, SR))
    d = det.feed(x, t_end=1.0)[0]
    assert d.sensor_type == "acoustic"
    assert _err(d.bearing_deg, 120.0) <= 4  # heading 90 + azimuth 30
    det2 = AcousticArrayDetector(_AlwaysDrone(), "mic-2", geom)
    d2 = det2.feed(rng.normal(size=(4, SR)), t_end=1.0)[0]
    assert d2.bearing_deg is None and d2.extra["peak_ratio"] < 3.0
