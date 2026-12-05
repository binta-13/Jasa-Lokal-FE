import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { mockCategories } from "@/mocks/fixtures/services";
import { server } from "@/mocks/server";

import { ApiError } from "./client";
import { searchServices, useSearchServices } from "./search";

const SERVICES_URL = "http://api.test/api/v1/catalog/services";
const servisAcId = mockCategories.find((category) => category.slug === "servis-ac")?.id;

async function expectApiError(promise: Promise<unknown>, code: string, status: number | null) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ code, status });
}

function recordRequests(): URL[] {
  const urls: URL[] = [];
  server.events.on("request:start", ({ request }) => {
    urls.push(new URL(request.url));
  });
  return urls;
}

describe("searchServices", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    server.events.removeAllListeners();
  });

  it("memetakan slug kategori ke categoryId lalu memanggil /api/v1/catalog/services", async () => {
    const requests = recordRequests();

    const result = await searchServices({ category: "servis-ac", city: "jakarta", sort: "price_asc" });

    expect(requests.map((url) => url.pathname)).toEqual(["/api/v1/catalog/categories", "/api/v1/catalog/services"]);
    // city dan sort belum didukung BE, jadi tidak dikirim.
    expect(requests[1]?.search).toBe(`?categoryId=${servisAcId}`);
    expect(result.data.map((item) => item.title)).toEqual([
      "Cuci AC Split 1/2-1 PK",
      "Isi Freon AC R32",
      "Bongkar Pasang AC",
    ]);
    expect(result.meta).toEqual({ count: 3 });
  });

  it("mengubah price Decimal string dari BE menjadi number", async () => {
    const result = await searchServices({ q: "freon", sort: "relevance" });
    expect(result.data[0]?.price).toBe(180000);
  });

  it("mengembalikan hasil kosong tanpa memanggil services bila slug kategori tidak dikenal", async () => {
    const requests = recordRequests();
    const result = await searchServices({ category: "tidak-ada", sort: "relevance" });
    expect(result).toEqual({ data: [], error: null, meta: { count: 0 } });
    expect(requests.map((url) => url.pathname)).toEqual(["/api/v1/catalog/categories"]);
  });

  it("memakai code dan pesan dari body error BE", async () => {
    await expectApiError(searchServices({ q: "error", sort: "relevance" }), "INTERNAL_ERROR", 500);
  });

  it("memberi HTTP_ERROR bila body error bukan envelope", async () => {
    server.use(http.get(SERVICES_URL, () => new HttpResponse("Bad Gateway", { status: 502 })));
    await expectApiError(searchServices({ sort: "relevance" }), "HTTP_ERROR", 502);
  });

  it("menolak respons sukses yang tidak sesuai schema", async () => {
    server.use(
      http.get(SERVICES_URL, () =>
        HttpResponse.json({ data: [{ id: "x", title: "Tanpa harga" }], error: null, meta: { count: 1 } }),
      ),
    );
    await expectApiError(searchServices({ sort: "relevance" }), "INVALID_RESPONSE", 200);
  });

  it("memberi NETWORK_ERROR bila server tidak bisa dihubungi", async () => {
    server.use(http.get(SERVICES_URL, () => HttpResponse.error()));
    await expectApiError(searchServices({ sort: "relevance" }), "NETWORK_ERROR", null);
  });

  it("memberi CONFIG_MISSING bila NEXT_PUBLIC_API_URL kosong", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    await expectApiError(searchServices({ sort: "relevance" }), "CONFIG_MISSING", null);
  });
});

describe("useSearchServices", () => {
  afterEach(() => server.events.removeAllListeners());

  it("memuat hasil dan memakai cache kategori antar pencarian", async () => {
    const requests = recordRequests();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result, rerender } = renderHook(
      ({ q }: { q: string }) => useSearchServices({ q, category: "servis-ac", sort: "relevance" }),
      { wrapper, initialProps: { q: "freon" } },
    );

    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.data.map((item) => item.title)).toEqual(["Isi Freon AC R32"]);

    rerender({ q: "cuci" });
    await waitFor(() => expect(result.current.data?.data.map((item) => item.title)).toEqual(["Cuci AC Split 1/2-1 PK"]));
    expect(requests.filter((url) => url.pathname.endsWith("/categories"))).toHaveLength(1);
  });
});
