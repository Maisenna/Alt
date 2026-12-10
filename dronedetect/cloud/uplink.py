"""Send the site's state and alerts to the droned website, and survive bad networks.

* State (the current tracks and sensor health) is "latest wins": if a send fails, the next send
  carries a newer state, so nothing is queued for it.
* Alerts are kept in a small SQLite outbox on disk until the website confirms them, so an alert
  raised during a network outage or a reboot still arrives. Each alert has a uid; the website
  ignores duplicates, so resending is safe.
* After a failure the uplink waits 2, 4, 8 ... up to 300 seconds before trying again.

The contract is documented in web/src/lib/ingest.ts (the receiving side).
"""
from __future__ import annotations

import json
import logging
import sqlite3
import time
import urllib.error
import urllib.request
from typing import Callable
from urllib.parse import urlparse

log = logging.getLogger("dronedetect.uplink")

MAX_ALERTS_PER_SEND = 50
MAX_BACKOFF_S = 300.0
SITE_RESEND_S = 600.0


class UplinkError(Exception):
    def __init__(self, status: int | None, message: str):
        super().__init__(message)
        self.status = status


def check_url(url: str) -> str | None:
    """None if the URL is acceptable, else the reason. Plain http is only allowed to this machine."""
    u = urlparse(url)
    if u.scheme == "https" and u.hostname:
        return None
    if u.scheme == "http" and u.hostname in ("localhost", "127.0.0.1", "::1"):
        return None
    return "must be https:// (plain http only to localhost)"


def http_post(url: str, key: str, timeout: float = 10.0) -> Callable[[dict], dict]:
    def post(payload: dict) -> dict:
        req = urllib.request.Request(url, data=json.dumps(payload, separators=(",", ":")).encode(), method="POST",
                                     headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read() or b"{}")
        except urllib.error.HTTPError as e:
            body = e.read()[:300].decode("utf-8", "replace")
            raise UplinkError(e.code, f"HTTP {e.code}: {body}") from None
        except (urllib.error.URLError, OSError, ValueError) as e:
            raise UplinkError(None, str(e)) from None

    return post


class Outbox:
    """Alerts waiting to be confirmed by the website. Survives restarts."""

    def __init__(self, path: str):
        self.db = sqlite3.connect(path, check_same_thread=False)
        self.db.execute("CREATE TABLE IF NOT EXISTS outbox (uid TEXT PRIMARY KEY, body TEXT NOT NULL, created REAL)")
        self.db.commit()

    def add(self, uid: str, alert: dict, now: float):
        self.db.execute("INSERT OR IGNORE INTO outbox VALUES (?,?,?)", (uid, json.dumps(alert), now))
        self.db.commit()

    def oldest(self, limit: int) -> list[dict]:
        rows = self.db.execute("SELECT body FROM outbox ORDER BY created, uid LIMIT ?", (limit,))
        return [json.loads(b) for (b,) in rows]

    def remove(self, uids: list[str]):
        self.db.executemany("DELETE FROM outbox WHERE uid = ?", [(u,) for u in uids])
        self.db.commit()

    def drop_older_than(self, cutoff: float) -> int:
        """Alerts older than the retention period are not sent at all (privacy)."""
        cur = self.db.execute("DELETE FROM outbox WHERE created < ?", (cutoff,))
        self.db.commit()
        return cur.rowcount

    def __len__(self) -> int:
        return self.db.execute("SELECT COUNT(*) FROM outbox").fetchone()[0]


def alert_uid(track_id: int, level: str, t: float) -> str:
    return f"{track_id}-{level}-{t:.3f}"


class Uplink:
    def __init__(self, post: Callable[[dict], dict], outbox: Outbox, clock: Callable[[], float] = time.time,
                 retention_s: float = 30 * 86400):
        self.post = post
        self.outbox = outbox
        self.clock = clock
        self.retention_s = retention_s
        self.failures = 0
        self.next_try = 0.0
        self.last_ok: float | None = None
        self.last_error: str | None = None
        self._site_sent_at: float | None = None
        self._site_json: str | None = None

    def add_alert(self, alert: dict):
        """alert: {"t", "track_id", "level", "reasons", "track"}; stored until the website confirms it."""
        uid = alert_uid(alert["track_id"], alert["level"], alert["t"])
        self.outbox.add(uid, {"uid": uid, **alert}, self.clock())

    def status(self) -> dict:
        return {"last_ok": self.last_ok, "failures": self.failures, "pending_alerts": len(self.outbox),
                "last_error": self.last_error}

    def send(self, state: dict | None, site: dict | None) -> bool:
        """One attempt. Returns True if the website accepted it. Skips (False) while backing off."""
        now = self.clock()
        if now < self.next_try:
            return False
        self.outbox.drop_older_than(now - self.retention_s)
        alerts = self.outbox.oldest(MAX_ALERTS_PER_SEND)
        payload: dict = {"v": 1, "sent_at": now, "alerts": alerts}
        site_json = json.dumps(site, sort_keys=True) if site is not None else None
        include_site = site is not None and (site_json != self._site_json or self._site_sent_at is None
                                             or now - self._site_sent_at >= SITE_RESEND_S)
        if include_site:
            payload["site"] = site
        if state is not None:
            payload["state"] = state
        try:
            self.post(payload)
        except UplinkError as e:
            self.failures += 1
            self.last_error = str(e)
            wait = min(MAX_BACKOFF_S, 2.0 ** self.failures)
            if e.status in (401, 403):
                wait = MAX_BACKOFF_S
                log.error("the website rejected the site key (%s). Check DD_SITE_KEY.", e)
            else:
                log.warning("uplink failed (%s); retrying in %.0f s, %d alerts waiting", e, wait, len(self.outbox))
            self.next_try = now + wait
            return False
        self.outbox.remove([a["uid"] for a in alerts])
        if include_site:
            self._site_json, self._site_sent_at = site_json, now
        if self.failures:
            log.info("uplink back after %d failed attempts", self.failures)
        self.failures, self.next_try, self.last_ok, self.last_error = 0, 0.0, now, None
        return True
