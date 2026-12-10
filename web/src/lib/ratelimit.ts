/**
 * Enkel grense per nøkkel (IP-adresse eller anleggsnøkkel) i et fast tidsvindu.
 * Den holdes i minnet til én serverinstans, så den stopper skjemaspam og feil i en anleggsserver,
 * men er ingen full beskyttelse mot et angrep fra mange adresser.
 */
export class RateLimiter {
  private hits = new Map<string, { start: number; n: number }>();
  private limit: number;
  private windowMs: number;
  private maxKeys: number;

  constructor(limit: number, windowMs: number, maxKeys = 10_000) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.maxKeys = maxKeys;
  }

  /** true hvis forespørselen er innenfor grensen. */
  allow(key: string, now = Date.now()): boolean {
    const h = this.hits.get(key);
    if (!h || now - h.start >= this.windowMs) {
      if (this.hits.size >= this.maxKeys) this.sweep(now);
      this.hits.set(key, { start: now, n: 1 });
      return true;
    }
    h.n += 1;
    return h.n <= this.limit;
  }

  private sweep(now: number) {
    for (const [k, h] of this.hits) if (now - h.start >= this.windowMs) this.hits.delete(k);
    if (this.hits.size >= this.maxKeys) this.hits.clear();
  }
}

/** Klientens IP bak Vercel sin proxy. */
export function clientIp(headers: Headers): string {
  return headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "ukjent";
}
