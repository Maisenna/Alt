"""Merge Remote ID frames per transmitter into drone state and emit Detections.

A drone sends its messages spread over several frames (or all at once in a
message pack). We keep the latest of each message kind per transmitter and emit
a Detection each time a Location message arrives.
"""
from __future__ import annotations

import time
from dataclasses import dataclass, field

from ..core import Detection, GeoPoint
from . import messages as m
from .transports import RemoteIdFrame

STALE_AFTER_S = 30.0


@dataclass
class _State:
    last_seen: float
    msgs: dict = field(default_factory=dict)


class RemoteIdTracker:
    def __init__(self, sensor_id: str):
        self.sensor_id = sensor_id
        self._state: dict[str, _State] = {}

    def update(self, frame: RemoteIdFrame, t: float | None = None, rssi: float | None = None) -> list[Detection]:
        t = time.time() if t is None else t
        st = self._state.setdefault(frame.transmitter, _State(last_seen=t))
        st.last_seen = t
        out = []
        for msg in frame.messages:
            st.msgs[m.message_kind(msg)] = msg
            if isinstance(msg, m.Location):
                det = self._detection(frame, st, msg, t, rssi)
                if det:
                    out.append(det)
        self._expire(t)
        return out

    def _detection(self, frame, st, loc: m.Location, t, rssi) -> Detection | None:
        if loc.latitude == 0 and loc.longitude == 0:
            return None  # no position fix yet
        basic: m.BasicID | None = st.msgs.get("basic_id")
        system: m.System | None = st.msgs.get("system")
        op: m.OperatorID | None = st.msgs.get("operator_id")
        alt = loc.height if loc.height > -1000 else (loc.altitude_geo if loc.altitude_geo > -1000 else None)
        pilot = None
        if system and not (system.operator_latitude == 0 and system.operator_longitude == 0):
            pilot = GeoPoint(system.operator_latitude, system.operator_longitude,
                             system.operator_altitude_geo if system.operator_altitude_geo > -1000 else None)
        vel = None
        if loc.speed_horizontal < 255 and loc.direction <= 360:
            import math
            rad = math.radians(loc.direction)
            vel = (loc.speed_horizontal * math.cos(rad), loc.speed_horizontal * math.sin(rad))
        status = m.STATUS[loc.status] if loc.status < len(m.STATUS) else str(loc.status)
        return Detection(
            sensor_id=self.sensor_id,
            sensor_type="remote_id",
            t=t,
            # Cooperative broadcast: identity is certain, position is self-reported (spoofable).
            confidence=0.95,
            label="drone" if not basic or basic.ua_type in (0, 2, 4, 15) else basic.ua_type_name,
            drone_id=basic.uas_id if basic else frame.transmitter,
            position=GeoPoint(loc.latitude, loc.longitude, alt),
            pilot_position=pilot,
            velocity_ne=vel,
            extra={
                "transport": frame.transport,
                "transmitter": frame.transmitter,
                "status": status,
                "emergency": loc.status == 3,
                "operator_id": op.operator_id if op else None,
                "rssi": rssi,
            },
        )

    def _expire(self, now: float):
        for k in [k for k, s in self._state.items() if now - s.last_seen > STALE_AFTER_S]:
            del self._state[k]
