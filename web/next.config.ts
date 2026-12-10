import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

// Live-dashbordet snakker med Supabase (REST og sanntid). Uten nøkler er siden helt lukket mot andre verter.
const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "");
const supabaseConnect = supabase ? ` ${supabase} ${supabase.replace(/^https:/, "wss:")}` : "";

// Statisk side uten tredjepartsskript. Next.js trenger inline-skript, derfor 'unsafe-inline' (se
// node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md, «Without Nonces»).
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  `connect-src 'self'${supabaseConnect}`,
  "media-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
