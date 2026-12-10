import { QUOTE_PRIVACY_VERSION, validateQuote } from "@/lib/quote";
import { clientIp, RateLimiter } from "@/lib/ratelimit";
import { insertRow, serverConfig } from "@/server/supabase";

const limiter = new RateLimiter(5, 10 * 60_000);
const MAX_BYTES = 16 * 1024;

/** Tilbudsskjemaet på /pakker. Lagres i Supabase (EU). Ingen betaling, ingen e-post sendes herfra. */
export async function POST(req: Request) {
  const cfg = serverConfig();
  if (!cfg) {
    return Response.json(
      { error: "Skjemaet er ikke koblet til ennå. Ingenting ble lagret." },
      { status: 503 },
    );
  }
  if (!limiter.allow(clientIp(req.headers))) {
    return Response.json({ error: "For mange forsøk. Prøv igjen om ti minutter." }, { status: 429 });
  }
  const raw = await req.text();
  if (raw.length > MAX_BYTES) return Response.json({ error: "For mye tekst." }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "Ugyldig skjema." }, { status: 400 });
  }
  const r = validateQuote(body);
  // Roboter får samme svar som mennesker, men ingenting lagres.
  if (!r.ok && "spam" in r) return Response.json({ ok: true }, { status: 201 });
  if (!r.ok) return Response.json({ errors: r.errors }, { status: 422 });
  try {
    await insertRow(cfg, "quote_requests", { ...r.value, privacy_version: QUOTE_PRIVACY_VERSION });
  } catch (e) {
    console.error("tilbud:", e instanceof Error ? e.message : e);
    return Response.json({ error: "Noe gikk galt hos oss. Ingenting ble lagret. Prøv igjen senere." }, { status: 502 });
  }
  return Response.json({ ok: true }, { status: 201 });
}
