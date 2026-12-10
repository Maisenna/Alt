"""Check a site before it goes live:  python -m dronedetect.doctor --site config/my_site.json [--online]

Errors stop the server from starting (see server/app.py). Warnings are things to look at.
Exit code: 0 = no errors, 1 = errors.
"""
from __future__ import annotations

import argparse
import json
import math
import os
import re
import sys
from dataclasses import dataclass
from pathlib import Path

from .core import SENSOR_TYPES
from .fusion.site import SiteConfig

WEAK_WORDS = ("change-me", "changeme", "password", "passord", "secret", "example", "default")
MIN_TOKEN_LEN = 16
SITE_KEY_RE = re.compile(r"^dd_live_[A-Za-z0-9_-]{32,}$")
MAX_SENSOR_DISTANCE_M = 5000


@dataclass
class Finding:
    level: str  # "error" | "warning" | "ok"
    text: str


def weak_token(tok: str | None) -> str | None:
    """Why a secret is too weak to use on a network, or None if it is fine."""
    if not tok:
        return "missing"
    if len(tok) < MIN_TOKEN_LEN:
        return f"shorter than {MIN_TOKEN_LEN} characters"
    low = tok.lower()
    for w in WEAK_WORDS:
        if w in low:
            return f'contains "{w}"'
    if len(set(tok)) < 6:
        return "too few different characters"
    return None


def _dist_m(lat1, lon1, lat2, lon2):
    dn = (lat2 - lat1) * 111_320
    de = (lon2 - lon1) * 111_320 * math.cos(math.radians(lat1))
    return math.hypot(dn, de)


def check_site(site: SiteConfig) -> list[Finding]:
    out: list[Finding] = []
    err = lambda t: out.append(Finding("error", t))  # noqa: E731
    warn = lambda t: out.append(Finding("warning", t))  # noqa: E731
    if not (-90 <= site.lat <= 90 and -180 <= site.lon <= 180):
        err("site lat/lon is not a valid position")
    if len(site.protected_zone) < 3:
        err("protected_zone needs at least 3 corners")
    for la, lo in site.protected_zone:
        if _dist_m(site.lat, site.lon, la, lo) > MAX_SENSOR_DISTANCE_M:
            err(f"protected_zone corner ({la}, {lo}) is more than {MAX_SENSOR_DISTANCE_M} m from the site centre: "
                "lat and lon swapped?")
            break
    if site.warning_radius_m <= 0:
        err("warning_radius_m must be positive")
    if site.retention_days > 30:
        warn(f"retention_days is {site.retention_days}; the website and privacy text promise 30")
    if site.pilot_precision_m_default < 100:
        warn("pilot_precision_m_default under 100 m shows pilots almost exactly before an ALERT")
    if not site.sensors:
        err("no sensors in the site file")
    seen_ids, seen_tokens = set(), {}
    for s in site.sensors:
        name = s.sensor_id or "?"
        if s.sensor_id in seen_ids:
            err(f"sensor id {name} is used twice")
        seen_ids.add(s.sensor_id)
        if s.sensor_type not in SENSOR_TYPES:
            err(f"{name}: unknown sensor_type {s.sensor_type!r} (allowed: {', '.join(sorted(SENSOR_TYPES))})")
        why = weak_token(s.token)
        if why:
            err(f"{name}: sensor token is {why}. Make one with: python -c \"import secrets;print(secrets.token_urlsafe(24))\"")
        elif s.token in seen_tokens:
            err(f"{name} and {seen_tokens[s.token]} share a token; give each sensor its own")
        if s.token:
            seen_tokens.setdefault(s.token, name)
        d = _dist_m(site.lat, site.lon, s.lat, s.lon)
        if d > MAX_SENSOR_DISTANCE_M:
            err(f"{name} is {d / 1000:.1f} km from the site centre: lat and lon swapped?")
        if s.sensor_type == "vision" and (s.heading_deg is None or not s.fov_deg):
            err(f"{name}: a camera needs heading_deg and fov_deg, or its bearings point the wrong way")
        if s.sensor_type == "radar" and s.alt_m is None:
            warn(f"{name}: radar without alt_m; altitudes are computed as if it stood on the ground")
    types = {s.sensor_type for s in site.sensors}
    if types and types <= {"acoustic", "vision"}:
        warn("only cameras and microphones: drones without Remote ID can raise warnings but no position ALERT")
    return out


def check_env(env: dict) -> list[Finding]:
    out: list[Finding] = []
    why = weak_token(env.get("DD_DASHBOARD_TOKEN"))
    if why:
        out.append(Finding("error", f"DD_DASHBOARD_TOKEN is {why}; anyone on the network could open the dashboard"))
    url, key = env.get("DD_CLOUD_URL"), env.get("DD_SITE_KEY")
    if url or key:
        from .cloud.uplink import check_url
        if not url:
            out.append(Finding("error", "DD_SITE_KEY is set but DD_CLOUD_URL is not"))
        elif check_url(url):
            out.append(Finding("error", f"DD_CLOUD_URL {check_url(url)}"))
        if not key:
            out.append(Finding("error", "DD_CLOUD_URL is set but DD_SITE_KEY is not"))
        elif not SITE_KEY_RE.match(key):
            out.append(Finding("error", "DD_SITE_KEY does not look like a site key (dd_live_...)"))
    return out


def check_online(env: dict) -> list[Finding]:
    """Send an empty message to the website with the site key; proves URL, network and key."""
    from .cloud.uplink import UplinkError, http_post
    try:
        http_post(env["DD_CLOUD_URL"], env["DD_SITE_KEY"])({"v": 1, "alerts": []})
    except UplinkError as e:
        hint = {401: "the website does not know this site key", 503: "the website has no database configured"}
        return [Finding("error", f"cloud check failed: {e}. {hint.get(e.status, '')}".strip())]
    return [Finding("ok", "the website accepted the site key")]


def run(site_path: str, env: dict, online: bool = False) -> list[Finding]:
    try:
        site = SiteConfig.load(site_path)
    except FileNotFoundError:
        return [Finding("error", f"site file {site_path} not found")]
    except (ValueError, TypeError, KeyError) as e:
        return [Finding("error", f"site file {site_path} could not be read: {e}")]
    found = check_site(site) + check_env(env)
    if online and env.get("DD_CLOUD_URL") and not any(f.level == "error" for f in found):
        found += check_online(env)
    return found


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Check a dronedetect site before it goes live")
    ap.add_argument("--site", default=os.environ.get("DD_SITE", "config/demo_site.json"))
    ap.add_argument("--online", action="store_true", help="also test the connection to the website")
    ap.add_argument("--json", action="store_true")
    a = ap.parse_args(argv)
    found = run(a.site, dict(os.environ), a.online)
    errors = sum(f.level == "error" for f in found)
    if a.json:
        print(json.dumps([f.__dict__ for f in found], indent=1))
    else:
        mark = {"error": "ERROR", "warning": "CHECK", "ok": "OK   "}
        for f in found:
            print(f"{mark[f.level]} {f.text}")
        print(f"\n{Path(a.site).name}: {errors} errors, {sum(f.level == 'warning' for f in found)} warnings"
              + ("" if errors else ". Ready."))
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
