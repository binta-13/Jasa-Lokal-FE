import { describe, expect, it } from "vitest";

import { queryKeys } from "./query-keys";
import { parseSearchFilters, toApiSearchParams, toSearchQueryString } from "./search-params";

describe("parseSearchFilters", () => {
  it("membaca semua filter yang valid dari objek searchParams maupun URLSearchParams", () => {
    const expected = {
      q: "servis ac",
      category: "servis-ac",
      city: "Bandung",
      minPrice: 50000,
      maxPrice: 200000,
      sort: "price_asc",
    };
    const raw = { q: "servis ac", category: "servis-ac", city: "Bandung", minPrice: "50000", maxPrice: "200000", sort: "price_asc" };

    expect(parseSearchFilters(raw)).toEqual(expected);
    expect(parseSearchFilters(new URLSearchParams(raw))).toEqual(expected);
  });

  it("memakai default dan membuang nilai yang tidak valid tanpa error", () => {
    expect(
      parseSearchFilters({
        q: "   ",
        category: "Servis AC!",
        minPrice: "abc",
        maxPrice: "-5",
        sort: "termurah",
      }),
    ).toEqual({ sort: "relevance" });
  });

  it("merapikan teks: trim, batas panjang, dan ambil nilai pertama bila param berulang", () => {
    const filters = parseSearchFilters({ q: ["  cuci ac  ", "lain"], city: " Jakarta " });
    expect(filters.q).toBe("cuci ac");
    expect(filters.city).toBe("Jakarta");
    expect(parseSearchFilters({ q: "a".repeat(150) }).q).toHaveLength(100);
  });

  it("membuang rentang harga yang terbalik, tetapi menerima min sama dengan max", () => {
    expect(parseSearchFilters({ minPrice: "200000", maxPrice: "100000" })).toEqual({ sort: "relevance" });
    expect(parseSearchFilters({ minPrice: "100000", maxPrice: "100000" })).toMatchObject({
      minPrice: 100000,
      maxPrice: 100000,
    });
  });
});

describe("toSearchQueryString", () => {
  it("menghasilkan URL kanonik: urutan tetap, tanpa nilai kosong dan sort default", () => {
    expect(toSearchQueryString({ sort: "relevance" })).toBe("");
    expect(toSearchQueryString({ sort: "rating", maxPrice: 100000, q: "cuci ac", city: undefined })).toBe(
      "q=cuci+ac&maxPrice=100000&sort=rating",
    );
  });

  it("round-trip parse lalu serialisasi tidak mengubah filter", () => {
    const url = "q=pipa&category=perbaikan-rumah&city=Bandung&minPrice=0&maxPrice=90000&sort=price_desc";
    const filters = parseSearchFilters(new URLSearchParams(url));
    expect(toSearchQueryString(filters)).toBe(url);
    expect(parseSearchFilters(new URLSearchParams(toSearchQueryString(filters)))).toEqual(filters);
  });
});

describe("toApiSearchParams", () => {
  it("hanya mengirim q dan categoryId yang didukung BE", () => {
    const filters = parseSearchFilters({ q: "ac", category: "servis-ac", city: "Bandung", minPrice: "1", sort: "rating" });
    expect(toApiSearchParams(filters, "cat-1").toString()).toBe("q=ac&categoryId=cat-1");
    expect(toApiSearchParams({ sort: "relevance" }).toString()).toBe("");
  });
});

describe("queryKeys.search.services", () => {
  it("URL yang setara menghasilkan query key yang sama", () => {
    const fromBareUrl = parseSearchFilters({});
    const fromExplicitDefault = parseSearchFilters({ sort: "relevance", q: "" });
    expect(queryKeys.search.services(fromBareUrl)).toEqual(queryKeys.search.services(fromExplicitDefault));
    expect(queryKeys.search.services({ sort: "relevance", q: "ac" })).not.toEqual(
      queryKeys.search.services({ sort: "relevance" }),
    );
  });
});
