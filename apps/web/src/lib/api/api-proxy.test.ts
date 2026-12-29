import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { afterEach, describe, expect, it, vi } from "vitest";

import nextConfig from "../../../next.config";
import { getApiBaseUrl } from "./client";

const rewrites = () => nextConfig(PHASE_PRODUCTION_BUILD).rewrites?.();

describe("proxy API", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("nonaktif secara default: browser memanggil BE langsung", async () => {
    expect(getApiBaseUrl()).toBe("http://api.test");
    expect(await rewrites()).toEqual([]);
  });

  it("aktif: browser memakai path relatif yang diteruskan ke BE", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_PROXY", "enabled");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "http://api.test/");
    expect(getApiBaseUrl()).toBe("");
    expect(await rewrites()).toEqual([
      { source: "/api/v1/:path*", destination: "http://api.test/api/v1/:path*" },
    ]);
  });

  it("aktif: server tetap memanggil BE langsung", () => {
    vi.stubEnv("NEXT_PUBLIC_API_PROXY", "enabled");
    vi.stubGlobal("window", undefined);
    expect(getApiBaseUrl()).toBe("http://api.test");
  });

  it("aktif tanpa URL BE: CONFIG_MISSING dan tidak ada rewrite", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_PROXY", "enabled");
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    expect(() => getApiBaseUrl()).toThrow(expect.objectContaining({ code: "CONFIG_MISSING" }));
    expect(await rewrites()).toEqual([]);
  });
});
