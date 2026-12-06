import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import type { NextConfig } from "next";

const defaultPageExtensions = ["tsx", "ts"];

export default function nextConfig(phase: string): NextConfig {
  return {
    reactStrictMode: true,
    // File `*.dev.tsx` (mis. katalog /dev/components) hanya dikenali sebagai
    // route saat `next dev`. Di `next build` route tersebut tidak ada sama sekali.
    pageExtensions:
      phase === PHASE_DEVELOPMENT_SERVER
        ? ["dev.tsx", ...defaultPageExtensions]
        : defaultPageExtensions,
  };
}
