/**
 * Serverens tilgang til Supabase (PostgREST) med service role. Brukes bare i src/app/api/.
 * Uten nøkler returnerer `serverConfig()` null, og API-rutene svarer 503.
 */
export type ServerConfig = { url: string; key: string };

export function serverConfig(): ServerConfig | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url: url.replace(/\/$/, ""), key } : null;
}

/** Nye «secret keys» (sb_secret_…) sendes bare som apikey; gamle JWT-nøkler også som Bearer. */
function headers(cfg: ServerConfig, extra: Record<string, string> = {}) {
  const h: Record<string, string> = { apikey: cfg.key, "Content-Type": "application/json", ...extra };
  if (cfg.key.startsWith("eyJ")) h.Authorization = `Bearer ${cfg.key}`;
  return h;
}

export async function insertRow(cfg: ServerConfig, table: string, row: Record<string, unknown>): Promise<void> {
  const r = await fetch(`${cfg.url}/rest/v1/${table}`, {
    method: "POST",
    headers: headers(cfg, { Prefer: "return=minimal" }),
    body: JSON.stringify(row),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`insert ${table}: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
}

export async function rpc<T>(cfg: ServerConfig, fn: string, args: Record<string, unknown>): Promise<T> {
  const r = await fetch(`${cfg.url}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: headers(cfg),
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`rpc ${fn}: HTTP ${r.status} ${(await r.text()).slice(0, 200)}`);
  return (await r.json()) as T;
}
