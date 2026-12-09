"""Site survey: run a site's own drone-free recordings through the detectors and fusion,
and report every false WARNING and ALERT with the file and time it came from.

Before relying on alerts at a new site, record its normal background (crowd, PA, traffic,
birds, floodlights, flags) for days, not minutes, and run it through this. The question it
answers: "on an ordinary day here, how often would staff be warned, and would anything ever
raise a false ALERT?" The pass criterion used in docs/RESULTS.md is zero ALERTs.

Raw recordings stay on the machine that runs this; the report holds only file names, times
and counts.
"""
from __future__ import annotations

from dataclasses import dataclass, field

from ..core import Detection
from ..fusion.engine import FusionEngine
from ..fusion.site import SiteConfig


@dataclass
class Finding:
    t: float
    level: str
    reasons: list
    sources: list = field(default_factory=list)  # [{"sensor_type", "file", "offset_s"}]


def run_stream(site: SiteConfig, dets: list[Detection], total_s: float) -> dict:
    """Fuse time-ordered detections over a timeline of total_s seconds. Each detection may
    carry extra["source_file"] and extra["offset_s"] so findings can be traced to a clip."""
    dets = sorted(dets, key=lambda d: d.t)
    eng = FusionEngine(site)
    last_by_type: dict[str, Detection] = {}
    findings: list[Finding] = []

    def collect(events):
        for e in events:
            if e.kind != "alert":
                continue
            src = []
            for st in e.snapshot.get("sensors", []):
                d = last_by_type.get(st)
                if d is not None:
                    src.append({"sensor_type": st, "file": d.extra.get("source_file"),
                                "offset_s": d.extra.get("offset_s")})
            findings.append(Finding(e.t, e.level, list(e.reasons), src))

    for d in dets:
        collect(eng.tick(d.t))
        last_by_type[d.sensor_type] = d
        collect(eng.ingest(d))
    collect(eng.tick(total_s + 30))
    h = max(total_s, 1e-9) / 3600
    n_w = sum(f.level == "WARNING" for f in findings)
    n_a = sum(f.level == "ALERT" for f in findings)
    return {
        "hours": total_s / 3600,
        "input_detections": len(dets),
        "warnings": n_w,
        "alerts": n_a,
        "warnings_per_hour": n_w / h,
        "alerts_per_hour": n_a / h,
        "pass_zero_alerts": n_a == 0,
        "findings": [f.__dict__ for f in findings],
    }
