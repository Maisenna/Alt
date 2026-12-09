"""ASTM F3411 / ASD-STAN EN 4709-002 Direct Remote ID message codec.

Each message is 25 bytes. Byte 0 holds message type (high nibble) and protocol
version (low nibble). Field layouts and scaling follow the reference
implementation opendroneid-core-c (Apache-2.0); tests/test_remoteid_reference.py
checks this module byte for byte against vectors produced by that library.
"""
from __future__ import annotations

import math
import struct
from dataclasses import asdict, dataclass, field
from typing import Union

MESSAGE_SIZE = 25
PROTOCOL_VERSION = 2

MSG_BASIC_ID = 0x0
MSG_LOCATION = 0x1
MSG_AUTH = 0x2
MSG_SELF_ID = 0x3
MSG_SYSTEM = 0x4
MSG_OPERATOR_ID = 0x5
MSG_PACK = 0xF

SPEED_DIV = (0.25, 0.75)
VSPEED_DIV = 0.5
LATLON_MULT = 10_000_000
ALT_DIV = 0.5
ALT_ADDER = 1000
INV_TIMESTAMP = 0xFFFF
MAX_TIMESTAMP = 3600

UA_TYPES = [
    "none", "aeroplane", "multirotor", "gyroplane", "hybrid_lift", "ornithopter", "glider",
    "kite", "free_balloon", "captive_balloon", "airship", "parachute", "rocket",
    "tethered_powered", "ground_obstacle", "other",
]
ID_TYPES = ["none", "serial_number", "caa_registration", "utm_assigned", "specific_session"]
STATUS = ["undeclared", "ground", "airborne", "emergency", "remote_id_system_failure"]


class DecodeError(ValueError):
    pass


def _ascii(raw: bytes) -> str:
    return raw.split(b"\x00", 1)[0].decode("ascii", errors="replace")


def _round_half_away(x: float) -> int:
    """C round(): halves round away from zero (Python's round() is banker's)."""
    return int(math.floor(x + 0.5)) if x >= 0 else -int(math.floor(-x + 0.5))


def _f32(x: float) -> float:
    return struct.unpack("<f", struct.pack("<f", x))[0]


def _clamp(v: int, lo: int, hi: int) -> int:
    return max(lo, min(hi, v))


def _dec_alt(v: int) -> float:
    return v * ALT_DIV - ALT_ADDER


def _enc_alt(alt: float) -> int:
    return _clamp(_round_half_away((_f32(alt) + ALT_ADDER) / ALT_DIV), 0, 0xFFFF)


def _enc_latlon(v: float) -> int:
    return _clamp(_round_half_away(v * LATLON_MULT), -180 * LATLON_MULT, 180 * LATLON_MULT)


@dataclass
class BasicID:
    ua_type: int
    id_type: int
    uas_id: str
    msg_type: int = field(default=MSG_BASIC_ID, repr=False)

    @property
    def ua_type_name(self) -> str:
        return UA_TYPES[self.ua_type] if self.ua_type < len(UA_TYPES) else str(self.ua_type)


@dataclass
class Location:
    status: int
    direction: float
    speed_horizontal: float
    speed_vertical: float
    latitude: float
    longitude: float
    altitude_baro: float
    altitude_geo: float
    height_type: int
    height: float
    horiz_accuracy: int
    vert_accuracy: int
    baro_accuracy: int
    speed_accuracy: int
    ts_accuracy: int
    timestamp: float  # seconds after the full hour (UTC); 0xFFFF = unknown
    msg_type: int = field(default=MSG_LOCATION, repr=False)


@dataclass
class Auth:
    auth_type: int
    page: int
    data: bytes
    msg_type: int = field(default=MSG_AUTH, repr=False)


@dataclass
class SelfID:
    desc_type: int
    desc: str
    msg_type: int = field(default=MSG_SELF_ID, repr=False)


@dataclass
class System:
    operator_location_type: int
    classification_type: int
    operator_latitude: float
    operator_longitude: float
    area_count: int
    area_radius: int
    area_ceiling: float
    area_floor: float
    category_eu: int
    class_eu: int
    operator_altitude_geo: float
    timestamp: int  # seconds since 2019-01-01 00:00 UTC
    msg_type: int = field(default=MSG_SYSTEM, repr=False)


@dataclass
class OperatorID:
    operator_id_type: int
    operator_id: str
    msg_type: int = field(default=MSG_OPERATOR_ID, repr=False)


Message = Union[BasicID, Location, Auth, SelfID, System, OperatorID]


def decode_message(raw: bytes) -> Message:
    if len(raw) < MESSAGE_SIZE:
        raise DecodeError(f"message is {len(raw)} bytes, need {MESSAGE_SIZE}")
    raw = bytes(raw[:MESSAGE_SIZE])
    mtype = raw[0] >> 4
    if mtype == MSG_BASIC_ID:
        return BasicID(ua_type=raw[1] & 0x0F, id_type=raw[1] >> 4, uas_id=_ascii(raw[2:22]))
    if mtype == MSG_LOCATION:
        flags = raw[1]
        speed_mult = flags & 0x01
        ew = (flags >> 1) & 0x01
        height_type = (flags >> 2) & 0x01
        status = flags >> 4
        (direction, sh, sv, lat, lon, alt_baro, alt_geo, height, acc_hv, acc_bs, ts, ts_acc) = \
            struct.unpack_from("<BBbiiHHHBBHB", raw, 2)
        speed = sh * SPEED_DIV[1] + 255 * SPEED_DIV[0] if speed_mult else sh * SPEED_DIV[0]
        return Location(
            status=status,
            direction=float(direction + 180 if ew else direction),
            speed_horizontal=speed,
            speed_vertical=sv * VSPEED_DIV,
            latitude=lat / LATLON_MULT,
            longitude=lon / LATLON_MULT,
            altitude_baro=_dec_alt(alt_baro),
            altitude_geo=_dec_alt(alt_geo),
            height_type=height_type,
            height=_dec_alt(height),
            horiz_accuracy=acc_hv & 0x0F,
            vert_accuracy=acc_hv >> 4,
            speed_accuracy=acc_bs & 0x0F,
            baro_accuracy=acc_bs >> 4,
            ts_accuracy=ts_acc & 0x0F,
            timestamp=float(INV_TIMESTAMP) if ts == INV_TIMESTAMP else ts / 10,
        )
    if mtype == MSG_AUTH:
        return Auth(auth_type=raw[1] >> 4, page=raw[1] & 0x0F, data=raw[2:])
    if mtype == MSG_SELF_ID:
        return SelfID(desc_type=raw[1], desc=_ascii(raw[2:25]))
    if mtype == MSG_SYSTEM:
        flags = raw[1]
        (op_lat, op_lon, area_count, area_radius, ceiling, floor, cat_class, op_alt, ts) = \
            struct.unpack_from("<iiHBHHBHI", raw, 2)
        return System(
            operator_location_type=flags & 0x03,
            classification_type=(flags >> 2) & 0x07,
            operator_latitude=op_lat / LATLON_MULT,
            operator_longitude=op_lon / LATLON_MULT,
            area_count=area_count,
            area_radius=area_radius * 10,
            area_ceiling=_dec_alt(ceiling),
            area_floor=_dec_alt(floor),
            category_eu=cat_class >> 4,
            class_eu=cat_class & 0x0F,
            operator_altitude_geo=_dec_alt(op_alt),
            timestamp=ts,
        )
    if mtype == MSG_OPERATOR_ID:
        return OperatorID(operator_id_type=raw[1], operator_id=_ascii(raw[2:22]))
    raise DecodeError(f"unknown message type {mtype:#x}")


def decode_pack(raw: bytes) -> list[Message]:
    """Decode a message pack (type 0xF): header, then N 25-byte messages."""
    if len(raw) < 3 or raw[0] >> 4 != MSG_PACK:
        raise DecodeError("not a message pack")
    size, count = raw[1], raw[2]
    if size != MESSAGE_SIZE or count > 9 or len(raw) < 3 + size * count:
        raise DecodeError(f"bad message pack header size={size} count={count} len={len(raw)}")
    return [decode_message(raw[3 + i * size: 3 + (i + 1) * size]) for i in range(count)]


def _hdr(mtype: int) -> int:
    return (mtype << 4) | PROTOCOL_VERSION


def _id_bytes(s: str, n: int) -> bytes:
    return s.encode("ascii")[:n].ljust(n, b"\x00")


def encode_message(m: Message) -> bytes:
    """Encode with the same rounding as opendroneid-core-c (for simulators and tests)."""
    if isinstance(m, BasicID):
        out = bytes([_hdr(MSG_BASIC_ID), (m.id_type << 4) | m.ua_type]) + _id_bytes(m.uas_id, 20) + b"\x00" * 3
    elif isinstance(m, Location):
        direction = _round_half_away(_f32(m.direction))
        if direction == 360:
            direction = 0
        ew = 1 if direction >= 180 else 0
        if ew:
            direction -= 180
        speed = _f32(m.speed_horizontal)
        if speed <= 255 * SPEED_DIV[0]:
            mult, sh = 0, _round_half_away(speed / SPEED_DIV[0])
        else:
            mult, sh = 1, _clamp(_round_half_away((speed - 255 * SPEED_DIV[0]) / SPEED_DIV[1]), 0, 255)
        sv = _clamp(_round_half_away(_f32(m.speed_vertical) / VSPEED_DIV), -128, 127)
        flags = (m.status << 4) | (m.height_type << 2) | (ew << 1) | mult
        ts = INV_TIMESTAMP if m.timestamp == INV_TIMESTAMP else \
            _clamp(_round_half_away(_f32(m.timestamp) * 10), 0, MAX_TIMESTAMP * 10)
        out = bytes([_hdr(MSG_LOCATION), flags]) + struct.pack(
            "<BBbiiHHHBBHB", _clamp(direction, 0, 255), sh, sv,
            _enc_latlon(m.latitude), _enc_latlon(m.longitude),
            _enc_alt(m.altitude_baro), _enc_alt(m.altitude_geo), _enc_alt(m.height),
            (m.vert_accuracy << 4) | m.horiz_accuracy, (m.baro_accuracy << 4) | m.speed_accuracy,
            ts, m.ts_accuracy & 0x0F) + b"\x00"
    elif isinstance(m, Auth):
        out = bytes([_hdr(MSG_AUTH), (m.auth_type << 4) | m.page]) + bytes(m.data[:23]).ljust(23, b"\x00")
    elif isinstance(m, SelfID):
        out = bytes([_hdr(MSG_SELF_ID), m.desc_type]) + _id_bytes(m.desc, 23)
    elif isinstance(m, System):
        flags = (m.classification_type << 2) | m.operator_location_type
        out = bytes([_hdr(MSG_SYSTEM), flags]) + struct.pack(
            "<iiHBHHBHI", _enc_latlon(m.operator_latitude), _enc_latlon(m.operator_longitude),
            m.area_count, _clamp(m.area_radius // 10, 0, 255), _enc_alt(m.area_ceiling),
            _enc_alt(m.area_floor), (m.category_eu << 4) | m.class_eu,
            _enc_alt(m.operator_altitude_geo), m.timestamp) + b"\x00"
    elif isinstance(m, OperatorID):
        out = bytes([_hdr(MSG_OPERATOR_ID), m.operator_id_type]) + _id_bytes(m.operator_id, 20) + b"\x00" * 3
    else:
        raise TypeError(type(m))
    assert len(out) == MESSAGE_SIZE, (type(m), len(out))
    return out


def encode_pack(messages: list[Message]) -> bytes:
    body = b"".join(encode_message(m) for m in messages)
    return bytes([_hdr(MSG_PACK), MESSAGE_SIZE, len(messages)]) + body


def to_dict(m: Message) -> dict:
    d = asdict(m)
    d.pop("msg_type", None)
    if isinstance(m, Auth):
        d["data"] = m.data.hex()
    return d


def message_kind(m: Message) -> str:
    return {MSG_BASIC_ID: "basic_id", MSG_LOCATION: "location", MSG_AUTH: "auth",
            MSG_SELF_ID: "self_id", MSG_SYSTEM: "system", MSG_OPERATOR_ID: "operator_id"}[m.msg_type]

