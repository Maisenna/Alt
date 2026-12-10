"""One format for tracks outside the fusion engine: the website's demo scenario and the live uplink.

Positions are [north, east] in metres from the site centre, so the website never needs coordinates.
"""
from __future__ import annotations

from ..fusion.geo import LocalFrame
from ..fusion.site import SiteConfig


def _ne(frame: LocalFrame, lat: float, lon: float) -> list[float]:
    n, e = frame.to_ne(lat, lon)
    return [round(n, 1), round(e, 1)]


def compact_track(s: dict, frame: LocalFrame) -> dict:
    """A FusionEngine snapshot -> the website's Track (web/src/lib/types.ts)."""
    p = s["position"]
    pilot = s["pilot"]
    out = {
        "id": s["id"], "level": s["level"], "reasons": s["reasons"], "drone_id": s["drone_id"],
        "model": s["model"], "sensors": s["sensors"], "operator_id": s["operator_id"], "emergency": s["emergency"],
        "pos": _ne(frame, p["lat"], p["lon"]) if p else None,
        "alt_m": round(p["alt_m"], 1) if p and p["alt_m"] is not None else None,
        "speed_ms": round(p["speed_ms"], 1) if p else None,
        "pilot": {"pos": _ne(frame, pilot["lat"], pilot["lon"]), "precision_m": pilot["precision_m"]} if pilot else None,
        "bearings": [{"sensor_id": k, "deg": round(v["deg"], 1)} for k, v in s["bearings"].items()],
    }
    if s.get("radar_class"):
        out["radar_class"] = s["radar_class"]
    return out


def site_geometry(site: SiteConfig, frame: LocalFrame, display_name: str | None = None) -> dict:
    """The site as the website draws it. Sensor tokens are never included."""
    return {
        "name": display_name or site.name,
        "warning_radius_m": site.warning_radius_m,
        "pilot_precision_m": site.pilot_precision_m_default,
        "zone": [_ne(frame, la, lo) for la, lo in site.protected_zone],
        "sensors": [{"id": x.sensor_id, "type": x.sensor_type, "pos": _ne(frame, x.lat, x.lon),
                     "heading_deg": x.heading_deg, "fov_deg": x.fov_deg} for x in site.sensors],
    }
