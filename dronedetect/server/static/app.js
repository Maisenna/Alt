"use strict";
const params = new URLSearchParams(location.search);
const TOKEN = params.get("token") || "";
const q = TOKEN ? `?token=${encodeURIComponent(TOKEN)}` : "";
const COLORS = { INFO: "#4c9aff", WARNING: "#f5a524", ALERT: "#ff4d4f" };
const SENSOR_ICON = { remote_id: "RID", rf_droneid: "RF", vision: "CAM", acoustic: "MIC", rf_spectrum: "RF", radar: "RAD" };
let site, map, soundOn = false, audioCtx = null, lastAlertIds = new Set(), tracks = [];

function destPoint(lat, lon, bearingDeg, distM) {
  const R = 6371000, b = bearingDeg * Math.PI / 180, d = distM / R;
  const la1 = lat * Math.PI / 180, lo1 = lon * Math.PI / 180;
  const la2 = Math.asin(Math.sin(la1) * Math.cos(d) + Math.cos(la1) * Math.sin(d) * Math.cos(b));
  const lo2 = lo1 + Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(la1), Math.cos(d) - Math.sin(la1) * Math.sin(la2));
  return [lo2 * 180 / Math.PI, la2 * 180 / Math.PI];
}
function circle(lat, lon, r) {
  const pts = []; for (let a = 0; a <= 360; a += 6) pts.push(destPoint(lat, lon, a, r)); return pts;
}
function distM(a, b) {
  const R = 6371000, dLat = (b.lat - a.lat) * Math.PI / 180, dLon = (b.lon - a.lon) * Math.PI / 180;
  const x = dLon * Math.cos((a.lat + b.lat) * Math.PI / 360); return Math.sqrt(x * x + dLat * dLat) * R;
}
const fc = (features) => ({ type: "FeatureCollection", features });
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

async function init() {
  const r = await fetch(`/api/site${q}`);
  if (r.status === 401) { document.body.innerHTML = "<p style='padding:20px'>Open this page with ?token=YOUR_DASHBOARD_TOKEN</p>"; return; }
  site = await r.json();
  document.getElementById("site-name").textContent = site.name;
  map = new maplibregl.Map({
    container: "map",
    // Tiles: set ?tiles=URL_TEMPLATE to use your own (offline) tile server; default is OpenStreetMap.
    style: { version: 8, sources: { osm: { type: "raster", tiles: [params.get("tiles") || "https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256, attribution: "© OpenStreetMap contributors" } },
      layers: [{ id: "osm", type: "raster", source: "osm", paint: { "raster-saturation": -0.8, "raster-brightness-max": 0.55 } }] },
    center: [site.lon, site.lat], zoom: 14,
  });
  map.on("load", () => { addStaticLayers(); connect(); loadAlerts(); });
}

function addStaticLayers() {
  const zone = site.protected_zone.map(([la, lo]) => [lo, la]); zone.push(zone[0]);
  map.addSource("zone", { type: "geojson", data: fc([{ type: "Feature", geometry: { type: "Polygon", coordinates: [zone] } }]) });
  map.addLayer({ id: "zone-fill", type: "fill", source: "zone", paint: { "fill-color": "#ff4d4f", "fill-opacity": 0.12 } });
  map.addLayer({ id: "zone-line", type: "line", source: "zone", paint: { "line-color": "#ff4d4f", "line-width": 2 } });
  map.addSource("radius", { type: "geojson", data: fc([{ type: "Feature", geometry: { type: "LineString", coordinates: circle(site.lat, site.lon, site.warning_radius_m) } }]) });
  map.addLayer({ id: "radius", type: "line", source: "radius", paint: { "line-color": "#f5a524", "line-width": 1.5, "line-dasharray": [3, 3] } });
  const fov = site.sensors.filter(s => s.heading_deg != null && s.fov_deg).map(s => {
    const pts = [[s.lon, s.lat]]; for (let a = s.heading_deg - s.fov_deg / 2; a <= s.heading_deg + s.fov_deg / 2; a += 3) pts.push(destPoint(s.lat, s.lon, a, 600));
    pts.push([s.lon, s.lat]); return { type: "Feature", geometry: { type: "Polygon", coordinates: [pts] } };
  });
  map.addSource("fov", { type: "geojson", data: fc(fov) });
  map.addLayer({ id: "fov", type: "fill", source: "fov", paint: { "fill-color": "#8a94a3", "fill-opacity": 0.08 } });
  map.addSource("sensors", { type: "geojson", data: fc(site.sensors.map(s => ({ type: "Feature",
    properties: { label: SENSOR_ICON[s.sensor_type] || "?" }, geometry: { type: "Point", coordinates: [s.lon, s.lat] } }))) });
  map.addLayer({ id: "sensors", type: "circle", source: "sensors", paint: { "circle-radius": 5, "circle-color": "#e6e9ee", "circle-stroke-color": "#0f1216", "circle-stroke-width": 2 } });
  for (const id of ["bearings", "trails", "pilotlinks", "pilots", "drones"]) map.addSource(id, { type: "geojson", data: fc([]) });
  const lvlColor = ["match", ["get", "level"], "ALERT", COLORS.ALERT, "WARNING", COLORS.WARNING, COLORS.INFO];
  map.addLayer({ id: "bearings", type: "line", source: "bearings", paint: { "line-color": lvlColor, "line-width": 2, "line-opacity": 0.7, "line-dasharray": [2, 2] } });
  map.addLayer({ id: "trails", type: "line", source: "trails", paint: { "line-color": lvlColor, "line-width": 2, "line-opacity": 0.6 } });
  map.addLayer({ id: "pilotlinks", type: "line", source: "pilotlinks", paint: { "line-color": "#c9d1d9", "line-width": 1, "line-dasharray": [1, 2] } });
  map.addLayer({ id: "pilots", type: "circle", source: "pilots", paint: { "circle-radius": ["case", ["==", ["get", "precision"], 0], 6, 10], "circle-color": "#c9d1d9", "circle-opacity": ["case", ["==", ["get", "precision"], 0], 0.9, 0.25], "circle-stroke-color": "#0f1216", "circle-stroke-width": 1 } });
  map.addLayer({ id: "drones", type: "circle", source: "drones", paint: { "circle-radius": 8, "circle-color": lvlColor, "circle-stroke-color": "#fff", "circle-stroke-width": 2 } });
}

function render() {
  const drones = [], trails = [], pilots = [], links = [], bearings = [];
  const counts = { ALERT: 0, WARNING: 0, INFO: 0 };
  for (const t of tracks) {
    counts[t.level] = (counts[t.level] || 0) + 1;
    const props = { level: t.level, id: t.id };
    if (t.position) drones.push({ type: "Feature", properties: props, geometry: { type: "Point", coordinates: [t.position.lon, t.position.lat] } });
    if (t.trail && t.trail.length > 1) trails.push({ type: "Feature", properties: props, geometry: { type: "LineString", coordinates: t.trail.map(([la, lo]) => [lo, la]) } });
    if (t.pilot) {
      pilots.push({ type: "Feature", properties: { precision: t.pilot.precision_m }, geometry: { type: "Point", coordinates: [t.pilot.lon, t.pilot.lat] } });
      if (t.position && t.pilot.precision_m === 0) links.push({ type: "Feature", geometry: { type: "LineString", coordinates: [[t.pilot.lon, t.pilot.lat], [t.position.lon, t.position.lat]] } });
    }
    if (!t.position) for (const b of Object.values(t.bearings || {})) {
      const [la, lo] = b.sensor_pos;
      bearings.push({ type: "Feature", properties: props, geometry: { type: "LineString", coordinates: [[lo, la], destPoint(la, lo, b.deg, 1500)] } });
    }
  }
  map.getSource("drones").setData(fc(drones)); map.getSource("trails").setData(fc(trails));
  map.getSource("pilots").setData(fc(pilots)); map.getSource("pilotlinks").setData(fc(links));
  map.getSource("bearings").setData(fc(bearings));
  for (const k of Object.keys(counts)) document.getElementById(`n-${k}`).textContent = counts[k] || 0;
  const order = { ALERT: 0, WARNING: 1, INFO: 2 };
  const list = [...tracks].sort((a, b) => order[a.level] - order[b.level]);
  document.getElementById("tracks").innerHTML = list.length ? list.map(t => {
    const d = t.position ? `${Math.round(distM(site, t.position))} m from site` : "bearing only";
    const alt = t.position && t.position.alt_m != null ? ` · ${Math.round(t.position.alt_m)} m alt` : "";
    return `<li class="${t.level}" data-id="${t.id}"><div class="row"><span class="lvl">${t.level}</span><span>#${t.id}</span></div>
      <div>${esc(t.model || t.drone_id || "Unknown drone")}</div>
      <div class="meta">${d}${alt} · ${t.sensors.map(s => SENSOR_ICON[s] || s).join(" + ")}</div>
      <div class="why">${esc(t.reasons[t.reasons.length - 1] || "")}</div>
      ${t.operator_id ? `<div class="meta">Operator ID: ${esc(t.operator_id)}</div>` : ""}</li>`;
  }).join("") : `<li class="empty">Nothing in the air.</li>`;
  for (const li of document.querySelectorAll("#tracks li[data-id]")) li.onclick = () => {
    const t = tracks.find(x => String(x.id) === li.dataset.id); if (t && t.position) map.flyTo({ center: [t.position.lon, t.position.lat], zoom: 16 });
  };
  const alerting = tracks.filter(t => t.level === "ALERT");
  const banner = document.getElementById("banner");
  banner.hidden = !alerting.length;
  banner.textContent = alerting.length ? `ALERT: ${alerting.map(t => `#${t.id} ${t.reasons[t.reasons.length - 1] || ""}`).join(" | ")}` : "";
}

function addAlert(a) {
  const ul = document.getElementById("alerts");
  if (ul.querySelector(".empty")) ul.innerHTML = "";
  const li = document.createElement("li"); li.className = a.level;
  li.innerHTML = `<div class="row"><span class="lvl">${a.level}</span><span>${new Date(a.t * 1000).toLocaleTimeString()}</span></div>
    <div>Track #${a.track_id}: ${esc((a.reasons || [])[a.reasons.length - 1] || "")}</div>`;
  ul.prepend(li);
  if (a.level === "ALERT" && soundOn && !lastAlertIds.has(a.track_id)) beep();
  lastAlertIds.add(a.track_id);
}

async function loadAlerts() {
  const r = await fetch(`/api/alerts${q}${q ? "&" : "?"}limit=50`); if (!r.ok) return;
  (await r.json()).reverse().forEach(addAlert);
}

function beep() {
  audioCtx = audioCtx || new AudioContext();
  const o = audioCtx.createOscillator(), g = audioCtx.createGain();
  o.frequency.value = 880; g.gain.value = 0.15; o.connect(g); g.connect(audioCtx.destination);
  o.start(); o.stop(audioCtx.currentTime + 0.4);
}
document.getElementById("sound").onclick = (e) => {
  soundOn = !soundOn; e.target.textContent = soundOn ? "Sound on" : "Sound off"; e.target.classList.toggle("on", soundOn);
  if (soundOn) { audioCtx = audioCtx || new AudioContext(); }
};

function connect() {
  const ws = new WebSocket(`${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws${q}`);
  const conn = document.getElementById("conn");
  ws.onopen = () => { conn.textContent = "live"; conn.className = "conn on"; };
  ws.onclose = () => { conn.textContent = "offline"; conn.className = "conn off"; setTimeout(connect, 2000); };
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.type === "tracks") { tracks = m.tracks; render(); renderHealth(m.health || []); }
    else if (m.type === "alert") addAlert(m);
  };
}
function renderHealth(list) {
  // A sensor that has not been heard for 60 s is shown, so a dead node is not mistaken for a quiet sky.
  const off = list.filter(s => !s.online).map(s => s.id);
  const el = document.getElementById("health");
  el.hidden = off.length === 0;
  el.textContent = off.length ? `no contact: ${off.join(", ")}` : "";
}
init();
