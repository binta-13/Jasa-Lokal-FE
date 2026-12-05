import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { server } from "@/mocks/server";

import { ApiError } from "./client";
import { searchServices, useSearchServices } from "./search";

const SEARCH_URL = "http://api.test/search/services";

async function expectApiError(promise: Promise<unknown>, code: string, status: number | null) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ApiError);
  expect(error).toMatchObject({ code, status });
}

describe("searchServices", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    server.events.removeAllListeners();
  });

  it("mengirim filter ternormalisasi ke /search/services dan mengembalikan respons tervalidasi", async () => {
    let requestedUrl: URL | undefined;
    server.events.on("request:start", ({ request }) => {
      requestedUrl = new URL(request.url);
    });

    const result = await searchServices({ category: "servis-ac", city: "jakarta", sort: "price_asc" });

    expect(requestedUrl?.pathname).toBe("/search/services");
    expect(requestedUrl?.search).toBe("?category=servis-ac&city=jakarta&sort=price_asc");
    expect(result.data.map((item) => item.id)).toEqual(["svc-01", "svc-03"]);
    expect(result.data[0]).not.toHaveProperty("categorySlug");
    expect(result.meta).toEqual({ nextCursor: null });
  });

  it("memakai code dan pesan dari body error BE", async () => {
    await expectApiError(searchServices({ q: "error", sort: "relevance" }), "INTERNAL_ERROR", 500);
  });

  it("memberi HTTP_ERROR bila body error bukan envelope", async () => {
    server.use(http.get(SEARCH_URL, () => new HttpResponse("Bad Gateway", { status: 502 })));
    await expectApiError(searchServices({ sort: "relevance" }), "HTTP_ERROR", 502);
  });

  it("menolak respons sukses yang tidak sesuai schema", async () => {
    server.use(
      http.get(SEARCH_URL, () =>
        HttpResponse.json({ data: [{ id: "x", title: "Tanpa harga" }], error: null, meta: { nextCursor: null } }),
      ),
    );
    await expectApiError(searchServices({ sort: "relevance" }), "INVALID_RESPONSE", 200);
  });

  it("memberi NETWORK_ERROR bila server tidak bisa dihubungi", async () => {
    server.use(http.get(SEARCH_URL, () => HttpResponse.error()));
    await expectApiError(searchServices({ sort: "relevance" }), "NETWORK_ERROR", null);
  });

  it("memberi CONFIG_MISSING bila NEXT_PUBLIC_API_URL kosong", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    await expectApiError(searchServices({ sort: "relevance" }), "CONFIG_MISSING", null);
  });
});

describe("useSearchServices", () => {
  it("memuat hasil lewat TanStack Query", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useSearchServices({ q: "freon", sort: "relevance" }), { wrapper });

    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.data.map((item) => item.title)).toEqual(["Isi Freon AC R32"]);
  });
});
