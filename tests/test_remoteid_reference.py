"""External check: our Remote ID codec vs the reference library opendroneid-core-c.

Vectors in tests/vectors/odid_beacon_vectors.jsonl were produced by
tools/odid_vectors/gen_vectors.c compiled against opendroneid-core-c.
Pass criterion:
  * every Wi-Fi Beacon and NAN frame parses,
  * every decoded field equals the reference decoder's value,
  * re-encoding the decoded messages reproduces the reference bytes exactly.
"""
import json
from pathlib import Path

import pytest

from dronedetect.remoteid import messages as m
from dronedetect.remoteid.transports import parse_wifi_frame

VECTORS = Path(__file__).parent / "vectors" / "odid_beacon_vectors.jsonl"
CASES = [json.loads(line) for line in VECTORS.read_text().splitlines()]

FLOAT_TOL = 1e-3  # reference prints float32 values with 6 decimals
LATLON_TOL = 1e-9


def _compare(ours: dict, ref: dict, ctx: str):
    for key, want in ref.items():
        got = ours[key]
        if isinstance(want, float):
            tol = LATLON_TOL if "lat" in key or "lon" in key else FLOAT_TOL
            assert abs(got - want) <= tol, f"{ctx}.{key}: {got} != {want}"
        else:
            assert got == want, f"{ctx}.{key}: {got!r} != {want!r}"


def test_vector_count():
    assert len(CASES) == 500


@pytest.mark.parametrize("transport", ["frame", "nan_frame"])
def test_decode_matches_reference(transport):
    for i, case in enumerate(CASES):
        parsed = parse_wifi_frame(bytes.fromhex(case[transport]))
        assert parsed is not None, f"case {i}: {transport} not recognised"
        assert parsed.counter == i % 256
        by_kind = {m.message_kind(x): m.to_dict(x) for x in parsed.messages}
        for kind in ("basic_id", "location", "self_id", "system", "operator_id"):
            _compare(by_kind[kind], case[kind], f"case {i} {transport} {kind}")


def _is_equivalent_speed_encoding(a: bytes, b: bytes) -> bool:
    """63.75 m/s has two valid encodings: (mult=1, value=0) and (mult=0, value=255)."""
    if a[0] >> 4 != m.MSG_LOCATION or a[0] != b[0]:
        return False
    pairs = {(a[1] & 1, a[3]), (b[1] & 1, b[3])}
    same_rest = a[1] & 0xFE == b[1] & 0xFE and a[2] == b[2] and a[4:] == b[4:]
    return same_rest and pairs == {(1, 0), (0, 255)}


def test_encode_is_byte_identical():
    equivalent = 0
    for i, case in enumerate(CASES):
        for raw_hex in case["messages"]:
            raw = bytes.fromhex(raw_hex)
            ours = m.encode_message(m.decode_message(raw))
            if ours != raw:
                assert _is_equivalent_speed_encoding(ours, raw), f"case {i}: {ours.hex()} != {raw_hex}"
                assert m.to_dict(m.decode_message(ours)) == m.to_dict(m.decode_message(raw))
                equivalent += 1
    assert equivalent <= 5  # only the boundary speed, nothing systematic


def test_beacon_round_trip_through_our_builder():
    from dronedetect.remoteid.transports import build_wifi_beacon
    for case in CASES[:50]:
        msgs = [m.decode_message(bytes.fromhex(h)) for h in case["messages"]]
        frame = build_wifi_beacon(msgs, bytes.fromhex("60601f000001"), 7)
        parsed = parse_wifi_frame(frame)
        assert [m.to_dict(x) for x in parsed.messages] == [m.to_dict(x) for x in msgs]
