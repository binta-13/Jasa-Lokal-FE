import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@/mocks/server";

import {
  fetchProvider,
  fetchProviders,
  isNotFoundError,
  parseProviderFilters,
  toProviderQueryString,
} from "./provider-directory";

describe("parseProviderFilters", () => {
  it("membaca filter valid dan memakai default", () => {
    expect(parseProviderFilters({ q: " ac ", city: "Bandung", category: "kebersihan", sort: "newest", page: "3" })).toEqual({
      q: "ac",
      city: "Bandung",
      category: "kebersihan",
      sort: "newest",
      page: 3,
    });
    expect(parseProviderFilters({})).toEqual({ q: undefined, city: undefined, category: undefined, sort: "rating", page: 1 });
    expect(parseProviderFilters({ category: "Servis AC!" }).category).toBeUndefined();
  });

  it("membuang nilai tidak valid tanpa error", () => {
    expect(parseProviderFilters({ q: "  ", sort: "termurah", page: "0" })).toMatchObject({ sort: "rating", page: 1 });
    expect(parseProviderFilters({ page: "-2" }).page).toBe(1);
    expect(parseProviderFilters({ page: "abc" }).page).toBe(1);
    expect(parseProviderFilters({ page: "999999" }).page).toBe(1);
  });
});

describe("toProviderQueryString", () => {
  it("menghilangkan nilai default dan round-trip stabil", () => {
    expect(toProviderQueryString({ sort: "rating", page: 1 })).toBe("");
    const url = "q=bersih&city=Jakarta&category=kebersihan&sort=newest&page=2";
    expect(toProviderQueryString(parseProviderFilters(new URLSearchParams(url)))).toBe(url);
  });
});

describe("fetchProviders", () => {
  it("mengirim sort, page, dan limit ke /api/v1/provider", async () => {
    const urls: URL[] = [];
    server.events.on("request:start", ({ request }) => {
      urls.push(new URL(request.url));
    });
    server.use(
      http.get("http://api.test/api/v1/provider", () =>
        HttpResponse.json({ data: [], error: null, meta: { page: 2, limit: 12, total: 0, totalPages: 0 } }),
      ),
    );
    const result = await fetchProviders({ q: "ac", category: "service-ac", sort: "rating", page: 2 });
    server.events.removeAllListeners();
    expect(result.meta.total).toBe(0);
    expect(urls[0]?.pathname).toBe("/api/v1/provider");
    expect(urls[0]?.search).toBe("?q=ac&category=service-ac&sort=rating&page=2&limit=12");
  });
});

describe("fetchProvider", () => {
  const row = {
    id: "p-1",
    displayName: "Budi Teknik",
    bio: null,
    city: "Bandung",
    latitude: null,
    longitude: null,
    ratingAvg: "4.5",
    ratingCount: 2,
    createdAt: "2026-12-01T00:00:00.000Z",
  };

  it("menerima baris profil tanpa categories (default [])", async () => {
    server.use(http.get("http://api.test/api/v1/provider/p-1", () => HttpResponse.json({ data: row, error: null, meta: {} })));
    expect(await fetchProvider("p-1")).toMatchObject({ id: "p-1", ratingAvg: 4.5, categories: [] });
  });

  it("menandai 404 dari BE sebagai not found", async () => {
    server.use(
      http.get("http://api.test/api/v1/provider/p-x", () =>
        HttpResponse.json({ data: null, error: { code: "NOT_FOUND", message: "x" }, meta: {} }, { status: 404 }),
      ),
    );
    const error: unknown = await fetchProvider("p-x").catch((caught: unknown) => caught);
    expect(isNotFoundError(error)).toBe(true);
  });
});
