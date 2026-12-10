import { maskPayload, MAX_BODY_BYTES, parseIngest } from "@/lib/ingest";
import { RateLimiter } from "@/lib/ratelimit";
import { hashSiteKey, keyFromAuthHeader } from "@/lib/sitekey";
import { rpc, serverConfig } from "@/server/supabase";

// Anleggsserveren sender hvert 2. sekund. 120 per minutt gir rom for at den tar igjen etter et brudd.
const limiter = new RateLimiter(120, 60_000);

/**
 * Mottak fra anleggsserveren (dronedetect/cloud/uplink.py). Formatet står i src/lib/ingest.ts.
 * Innholdet kontrolleres og maskeres her før det lagres, uansett hva anlegget har gjort.
 */
export async function POST(req: Request) {
  const cfg = serverConfig();
  if (!cfg) return Response.json({ error: "no database configured" }, { status: 503 });
  const key = keyFromAuthHeader(req.headers.get("authorization"));
  if (!key) return Response.json({ error: "missing or malformed site key" }, { status: 401 });
  const keyHash = hashSiteKey(key);
  if (!limiter.allow(keyHash)) return Response.json({ error: "too many requests" }, { status: 429 });
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > MAX_BODY_BYTES) return Response.json({ error: "body too large" }, { status: 413 });
  const raw = await req.text();
  if (raw.length > MAX_BODY_BYTES) return Response.json({ error: "body too large" }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "invalid JSON" }, { status: 400 });
  }
  const parsed = parseIngest(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 422 });
  const p = maskPayload(parsed.value);
  try {
    const r = await rpc<{ ok: boolean; alerts_accepted?: number }>(cfg, "ingest", {
      p_key_hash: keyHash,
      p_site: p.site,
      p_state: p.state,
      p_alerts: p.alerts,
    });
    if (!r.ok) return Response.json({ error: "unknown or revoked site key" }, { status: 401 });
    return Response.json({ ok: true, alerts_accepted: r.alerts_accepted ?? 0 });
  } catch (e) {
    console.error("ingest:", e instanceof Error ? e.message : e);
    return Response.json({ error: "storage failed; retry" }, { status: 502 });
  }
}
