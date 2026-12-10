"""Central server: receives sensor detections, runs fusion, serves the operator dashboard.

Run:  DD_SITE=config/my_site.json DD_DASHBOARD_TOKEN=... uvicorn --factory dronedetect.server.app:create_app

The server refuses to start while the site has weak secrets (python -m dronedetect.doctor lists them).
For the bundled demo site only: DD_ALLOW_INSECURE_DEMO=1.

Optional cloud uplink (droned website): DD_CLOUD_URL=https://.../api/ingest DD_SITE_KEY=dd_live_...

Security / privacy
  * Sensor nodes authenticate with a per-sensor token (X-Sensor-Token).
  * Dashboard and read APIs require DD_DASHBOARD_TOKEN (Bearer header or ?token=).
    Pilot positions and operator IDs are personal data (GDPR): exact values are shown
    only for ALERT-level tracks, and stored alerts are deleted after retention_days.
  * Run on premises. Raw audio and video never leave the sensor nodes; only detections do.
"""
from __future__ import annotations

import asyncio
import hmac
import json
import logging
import os
import sqlite3
import time
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Header, HTTPException, Query, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from ..cloud.frames import compact_track, site_geometry
from ..cloud.uplink import Outbox, Uplink, http_post
from ..core import Detection
from ..doctor import check_env, check_site
from ..fusion.engine import Event, FusionEngine
from ..fusion.site import SiteConfig
from ..radar import RadarPlot, plot_to_detection
from ..remoteid.tracker import RemoteIdTracker
from ..remoteid.transports import parse_ble_advertisement, parse_wifi_frame
from .health import SensorHealth

log = logging.getLogger("dronedetect")
STATIC = Path(__file__).parent / "static"


class RawFrame(BaseModel):
    sensor_id: str
    kind: str  # "wifi" (802.11 frame, no radiotap) or "ble" (advertising data)
    hex: str
    address: str | None = None  # BLE advertiser address
    rssi: float | None = None
    t: float | None = None


class RadarPlotIn(BaseModel):
    sensor_id: str
    range_m: float
    azimuth_deg: float
    elevation_deg: float = 0.0
    t: float | None = None
    track_id: str | None = None
    classification: str = "unknown"
    class_confidence: float = 0.5
    radial_velocity_ms: float | None = None
    range_sigma_m: float = 5.0
    azimuth_sigma_deg: float = 1.0


class Store:
    """Alert log in SQLite with retention-based deletion."""

    def __init__(self, path: str, retention_days: int):
        self.db = sqlite3.connect(path, check_same_thread=False)
        self.db.execute("CREATE TABLE IF NOT EXISTS alerts (t REAL, track_id INTEGER, level TEXT, body TEXT)")
        self.retention_s = retention_days * 86400

    def add(self, ev: Event):
        self.db.execute("INSERT INTO alerts VALUES (?,?,?,?)",
                        (ev.t, ev.track_id, ev.level, json.dumps({"reasons": ev.reasons, "snapshot": ev.snapshot})))
        self.db.commit()

    def recent(self, limit: int) -> list[dict]:
        rows = self.db.execute("SELECT t, track_id, level, body FROM alerts ORDER BY t DESC LIMIT ?", (limit,))
        return [{"t": t, "track_id": tid, "level": lvl, **json.loads(b)} for t, tid, lvl, b in rows]

    def purge(self, now: float) -> int:
        cur = self.db.execute("DELETE FROM alerts WHERE t < ?", (now - self.retention_s,))
        self.db.commit()
        return cur.rowcount


class Heartbeat(BaseModel):
    sensor_id: str


class State:
    def __init__(self, site: SiteConfig, db_path: str, dashboard_token: str | None, clock=time.time):
        self.site = site
        self.engine = FusionEngine(site)
        self.health = SensorHealth(site)
        self.uplink: Uplink | None = None
        self.store = Store(db_path, site.retention_days)
        self.store_path = db_path
        self.dashboard_token = dashboard_token
        self.clients: set[WebSocket] = set()
        self.rid_trackers: dict[str, RemoteIdTracker] = {}
        self.lock = asyncio.Lock()
        self.clock = clock

    async def broadcast(self, msg: dict):
        dead = []
        for ws in self.clients:
            try:
                await ws.send_json(msg)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.clients.discard(ws)

    async def handle_events(self, events: list[Event]):
        for ev in events:
            if ev.kind == "alert":
                self.store.add(ev)
                if self.uplink is not None:
                    self.uplink.add_alert({"t": ev.t, "track_id": ev.track_id, "level": ev.level,
                                           "reasons": ev.reasons,
                                           "track": compact_track(ev.snapshot, self.engine.frame)})
                await self.broadcast({"type": "alert", "t": ev.t, "track_id": ev.track_id,
                                      "level": ev.level, "reasons": ev.reasons, "snapshot": ev.snapshot})


class InsecureConfig(RuntimeError):
    pass


def create_app(site_path: str | None = None, db_path: str | None = None,
               dashboard_token: str | None = None, tick_s: float = 1.0, allow_insecure: bool | None = None,
               cloud_post=None, uplink_s: float | None = None) -> FastAPI:
    site = SiteConfig.load(site_path or os.environ.get("DD_SITE", "config/demo_site.json"))
    token = dashboard_token if dashboard_token is not None else os.environ.get("DD_DASHBOARD_TOKEN")
    if allow_insecure is None:
        allow_insecure = os.environ.get("DD_ALLOW_INSECURE_DEMO") == "1"
    env = dict(os.environ, DD_DASHBOARD_TOKEN=token or "")
    errors = [f.text for f in check_site(site) + check_env(env) if f.level == "error"]
    if errors and not allow_insecure:
        raise InsecureConfig("refusing to start; fix these (python -m dronedetect.doctor):\n  - " + "\n  - ".join(errors))
    for e in errors:
        log.warning("INSECURE DEMO MODE: %s", e)
    st = State(site, db_path or os.environ.get("DD_DB", "dronedetect.sqlite"), token)
    cloud_url, site_key = env.get("DD_CLOUD_URL"), env.get("DD_SITE_KEY")
    if cloud_post is not None or (cloud_url and site_key):
        post = cloud_post or http_post(cloud_url, site_key)
        st.uplink = Uplink(post, Outbox(os.environ.get("DD_OUTBOX", str(Path(st.store_path).with_suffix(".outbox.sqlite")))),
                           clock=st.clock, retention_s=site.retention_days * 86400)
    geometry = site_geometry(site, st.engine.frame, os.environ.get("DD_SITE_DISPLAY_NAME"))
    uplink_every = uplink_s if uplink_s is not None else float(os.environ.get("DD_UPLINK_S", "2"))

    def cloud_state(now: float) -> dict:
        return {"t": now, "tracks": [compact_track(x, st.engine.frame) for x in st.engine.snapshots(now)],
                "health": st.health.report(now)}

    async def uplinker():
        while True:
            async with st.lock:
                state = cloud_state(st.clock())
            await asyncio.to_thread(st.uplink.send, state, geometry)
            await asyncio.sleep(uplink_every)

    async def ticker():
        while True:
            await asyncio.sleep(tick_s)
            async with st.lock:
                now = st.clock()
                await st.handle_events(st.engine.tick(now))
                await st.broadcast({"type": "tracks", "t": now, "tracks": st.engine.snapshots(now),
                                    "health": st.health.report(now)})

    async def purger():
        while True:
            n = st.store.purge(st.clock())
            if n:
                log.info("retention: deleted %d alerts", n)
            await asyncio.sleep(3600)

    @asynccontextmanager
    async def lifespan(app):
        tasks = [asyncio.create_task(ticker()), asyncio.create_task(purger())]
        if st.uplink is not None:
            tasks.append(asyncio.create_task(uplinker()))
        yield
        for t in tasks:
            t.cancel()

    app = FastAPI(title="dronedetect", lifespan=lifespan)
    app.state.dd = st
    app.state.cloud_state = cloud_state
    app.state.geometry = geometry

    def require_dashboard(authorization: str | None, token_q: str | None):
        if not st.dashboard_token:
            return
        given = token_q or (authorization[7:] if authorization and authorization.startswith("Bearer ") else "")
        if not hmac.compare_digest(given.encode(), st.dashboard_token.encode()):
            raise HTTPException(401, "dashboard token required")

    def require_sensor(sensor_id: str, token: str | None):
        s = site.sensor(sensor_id)
        if s is None:
            raise HTTPException(403, f"unknown sensor {sensor_id}")
        if not s.token or not token or not hmac.compare_digest(token.encode(), s.token.encode()):
            raise HTTPException(403, "bad sensor token")
        st.health.seen(sensor_id, st.clock())
        return s

    @app.get("/")
    def index():
        return FileResponse(STATIC / "index.html")

    app.mount("/static", StaticFiles(directory=STATIC), name="static")

    @app.get("/api/site")
    def get_site(authorization: str | None = Header(None), token: str | None = Query(None)):
        require_dashboard(authorization, token)
        return {"name": site.name, "lat": site.lat, "lon": site.lon, "protected_zone": site.protected_zone,
                "warning_radius_m": site.warning_radius_m,
                "sensors": [{"sensor_id": s.sensor_id, "sensor_type": s.sensor_type, "lat": s.lat, "lon": s.lon,
                             "heading_deg": s.heading_deg, "fov_deg": s.fov_deg} for s in site.sensors]}

    @app.get("/api/tracks")
    async def get_tracks(authorization: str | None = Header(None), token: str | None = Query(None)):
        require_dashboard(authorization, token)
        async with st.lock:
            return st.engine.snapshots(st.clock())

    @app.get("/api/alerts")
    def get_alerts(limit: int = 100, authorization: str | None = Header(None), token: str | None = Query(None)):
        require_dashboard(authorization, token)
        return st.store.recent(min(limit, 1000))

    @app.get("/api/health")
    def get_health(authorization: str | None = Header(None), token: str | None = Query(None)):
        require_dashboard(authorization, token)
        return {"sensors": st.health.report(st.clock()),
                "uplink": st.uplink.status() if st.uplink is not None else None}

    @app.post("/api/heartbeat")
    def post_heartbeat(hb: Heartbeat, x_sensor_token: str | None = Header(None)):
        """Nodes call this every ~10 s so that a quiet sky is not mistaken for a dead sensor."""
        require_sensor(hb.sensor_id, x_sensor_token)
        return {"ok": True}

    @app.post("/api/detections")
    async def post_detections(request: Request, x_sensor_token: str | None = Header(None)):
        body = await request.json()
        items = body if isinstance(body, list) else [body]
        dets = []
        for it in items:
            require_sensor(it.get("sensor_id", ""), x_sensor_token)
            try:
                dets.append(Detection.from_dict(it))
            except (TypeError, ValueError) as e:
                raise HTTPException(422, f"bad detection: {e}")
        async with st.lock:
            for d in dets:
                await st.handle_events(st.engine.ingest(d))
        return {"accepted": len(dets)}

    @app.post("/api/remoteid/frames")
    async def post_rid_frames(frames: list[RawFrame], x_sensor_token: str | None = Header(None)):
        """For simple nodes (ESP32, Pi) that forward raw frames instead of decoding them."""
        accepted = 0
        for f in frames:
            require_sensor(f.sensor_id, x_sensor_token)
            raw = bytes.fromhex(f.hex)
            try:
                parsed = parse_wifi_frame(raw) if f.kind == "wifi" else parse_ble_advertisement(raw, f.address or "?")
            except ValueError:
                parsed = None
            if parsed is None:
                continue
            tracker = st.rid_trackers.setdefault(f.sensor_id, RemoteIdTracker(f.sensor_id))
            async with st.lock:
                for d in tracker.update(parsed, f.t or st.clock(), f.rssi):
                    await st.handle_events(st.engine.ingest(d))
            accepted += 1
        return {"accepted": accepted}

    @app.post("/api/radar/plots")
    async def post_radar_plots(plots: list[RadarPlotIn], x_sensor_token: str | None = Header(None)):
        """Range/azimuth/elevation reports from a radar adapter; converted to positions here."""
        dets = []
        for p in plots:
            s = require_sensor(p.sensor_id, x_sensor_token)
            if s.sensor_type != "radar":
                raise HTTPException(422, f"{p.sensor_id} is not a radar")
            fields = p.model_dump(exclude={"sensor_id", "t"})
            try:
                plot = RadarPlot(t=p.t or st.clock(), **fields)
            except ValueError as e:
                raise HTTPException(422, f"bad plot: {e}")
            dets.append(plot_to_detection(s.sensor_id, s.lat, s.lon, plot, s.alt_m or 0.0))
        async with st.lock:
            for d in dets:
                await st.handle_events(st.engine.ingest(d))
        return {"accepted": len(dets)}

    @app.websocket("/ws")
    async def ws(websocket: WebSocket, token: str | None = Query(None)):
        if st.dashboard_token and not (token and hmac.compare_digest(token.encode(), st.dashboard_token.encode())):
            await websocket.close(code=4401)
            return
        await websocket.accept()
        st.clients.add(websocket)
        try:
            async with st.lock:
                now = st.clock()
                await websocket.send_json({"type": "tracks", "t": now, "tracks": st.engine.snapshots(now)})
            while True:
                await websocket.receive_text()
        except WebSocketDisconnect:
            st.clients.discard(websocket)

    return app

