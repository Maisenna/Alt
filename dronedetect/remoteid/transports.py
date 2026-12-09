"""Extract Remote ID message packs from the radio transports in ASTM F3411 / EN 4709-002.

Supported:
  * Wi-Fi Beacon: vendor IE 221, OUI FA:0B:BC, type 0x0D, 1-byte counter, message pack.
  * Wi-Fi NAN action frame: category 0x04, action 0x09, OUI 50:6F:9A type 0x13,
    Service Descriptor Attribute with service id 88:69:19:9D:92:09.
  * Bluetooth legacy advertising (BT4): AD type 0x16 (service data), UUID 0xFFFA,
    app code 0x0D, 1-byte counter, one 25-byte message.
  * Bluetooth extended advertising (BT5 Long Range): same AD header, message pack.

Input is the raw bytes a capture tool gives (802.11 frame without radiotap header,
or BLE advertising payload AD structures). Output is (transmitter id, counter, messages).
"""
from __future__ import annotations

from dataclasses import dataclass

from . import messages as m

ASD_STAN_OUI = b"\xfa\x0b\xbc"
WFA_OUI = b"\x50\x6f\x9a"
NAN_SERVICE_ID = bytes.fromhex("8869199d9209")
NAN_DEST = bytes.fromhex("516f9a010000")
BLE_UUID_ODID = 0xFFFA
BLE_APP_CODE = 0x0D


@dataclass
class RemoteIdFrame:
    transport: str  # wifi_beacon | wifi_nan | ble_legacy | ble_extended
    transmitter: str  # MAC address (randomised by some drones)
    counter: int
    messages: list[m.Message]


def _mac(b: bytes) -> str:
    return ":".join(f"{x:02x}" for x in b)


def parse_wifi_frame(frame: bytes) -> RemoteIdFrame | None:
    """Parse an 802.11 management frame (no radiotap). Returns None if it carries no Remote ID."""
    if len(frame) < 24:
        return None
    fc = frame[0]
    ftype = (fc >> 2) & 0x3
    subtype = (fc >> 4) & 0xF
    if ftype != 0:
        return None
    sa = frame[10:16]
    if subtype == 8:  # beacon
        return _parse_beacon(frame, sa)
    if subtype == 13:  # action
        return _parse_nan(frame, sa)
    return None


def _parse_beacon(frame: bytes, sa: bytes) -> RemoteIdFrame | None:
    pos = 24 + 12  # mgmt header + timestamp/interval/capability
    while pos + 2 <= len(frame):
        eid, elen = frame[pos], frame[pos + 1]
        body = frame[pos + 2: pos + 2 + elen]
        if len(body) < elen:
            return None
        if eid == 221 and body[:3] == ASD_STAN_OUI and len(body) >= 5 and body[3] == 0x0D:
            counter = body[4]
            msgs = m.decode_pack(body[5:])
            return RemoteIdFrame("wifi_beacon", _mac(sa), counter, msgs)
        pos += 2 + elen
    return None


def _parse_nan(frame: bytes, sa: bytes) -> RemoteIdFrame | None:
    if frame[4:10] != NAN_DEST:
        return None
    p = 24
    if frame[p: p + 6] != b"\x04\x09" + WFA_OUI + b"\x13":
        return None
    p += 6
    while p + 3 <= len(frame):
        attr_id = frame[p]
        attr_len = int.from_bytes(frame[p + 1: p + 3], "little")
        body = frame[p + 3: p + 3 + attr_len]
        if attr_id == 0x03 and body[:6] == NAN_SERVICE_ID:
            # service_id(6) instance(1) requestor(1) control(1) info_len(1) info
            if len(body) < 10:
                return None
            info_len = body[9]
            info = frame[p + 3 + 10: p + 3 + 10 + info_len]
            if len(info) < info_len or info_len < 1:
                return None
            return RemoteIdFrame("wifi_nan", _mac(sa), info[0], m.decode_pack(info[1:]))
        p += 3 + attr_len
    return None


def parse_ble_advertisement(adv_data: bytes, address: str) -> RemoteIdFrame | None:
    """Parse BLE advertising data (sequence of AD structures: len, type, data)."""
    p = 0
    while p < len(adv_data):
        ln = adv_data[p]
        if ln == 0 or p + 1 + ln > len(adv_data):
            return None
        ad_type = adv_data[p + 1]
        data = adv_data[p + 2: p + 1 + ln]
        if ad_type == 0x16 and len(data) >= 4:
            uuid = int.from_bytes(data[:2], "little")
            if uuid == BLE_UUID_ODID and data[2] == BLE_APP_CODE:
                counter = data[3]
                payload = data[4:]
                if payload and payload[0] >> 4 == m.MSG_PACK:
                    return RemoteIdFrame("ble_extended", address, counter, m.decode_pack(payload))
                return RemoteIdFrame("ble_legacy", address, counter, [m.decode_message(payload)])
        p += 1 + ln
    return None


def build_ble_legacy_adv(msg: m.Message, counter: int) -> bytes:
    """Build BT4 legacy advertising data for one message (used by the simulator)."""
    body = BLE_UUID_ODID.to_bytes(2, "little") + bytes([BLE_APP_CODE, counter & 0xFF]) + m.encode_message(msg)
    return bytes([len(body) + 1, 0x16]) + body


def build_wifi_beacon(msgs: list[m.Message], mac: bytes, counter: int, ssid: bytes = b"RID") -> bytes:
    """Build an 802.11 beacon carrying a Remote ID message pack (used by the simulator)."""
    hdr = b"\x80\x00\x00\x00" + b"\xff" * 6 + mac + mac + b"\x00\x00"
    fixed = b"\x00" * 8 + (100).to_bytes(2, "little") + b"\x21\x04"
    ies = bytes([0, len(ssid)]) + ssid + b"\x01\x01\x8c"
    pack = m.encode_pack(msgs)
    vendor = ASD_STAN_OUI + b"\x0d" + bytes([counter & 0xFF]) + pack
    ies += bytes([221, len(vendor)]) + vendor
    return hdr + fixed + ies
