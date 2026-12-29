import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import type { NextConfig } from "next";

const defaultPageExtensions = ["tsx", "ts"];

/** Proxy /api/v1 ke BE (opsional). Pasangannya: `getApiBaseUrl` di src/lib/api/client.ts. */
function apiProxyRewrites() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  if (process.env.NEXT_PUBLIC_API_PROXY !== "enabled" || !apiUrl) return [];
  return [{ source: "/api/v1/:path*", destination: `${apiUrl}/api/v1/:path*` }];
}

export default function nextConfig(phase: string): NextConfig {
  return {
    reactStrictMode: true,
    rewrites: async () => apiProxyRewrites(),
    // File `*.dev.tsx` (mis. katalog /dev/components) hanya dikenali sebagai
    // route saat `next dev`. Di `next build` route tersebut tidak ada sama sekali.
    pageExtensions:
      phase === PHASE_DEVELOPMENT_SERVER
        ? ["dev.tsx", ...defaultPageExtensions]
        : defaultPageExtensions,
  };
}
