import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { server } from "@/mocks/server";

import { redirectToLogin } from "./auth-redirect";
import { ApiError, apiGet, apiRequest } from "./client";

vi.mock("./auth-redirect", () => ({ redirectToLogin: vi.fn() }));

const API = "http://api.test";
const okSchema = z.object({ data: z.object({ ok: z.boolean() }), error: z.null(), meta: z.object({}) });
const ok = () => HttpResponse.json({ data: { ok: true }, error: null, meta: {} });
const unauthorized = (code = "UNAUTHENTICATED") =>
  HttpResponse.json({ data: null, error: { code, message: "Token tidak valid" }, meta: {} }, { status: 401 });

/** Endpoint terproteksi: 401 sampai refresh berhasil dipanggil. */
function protectedEndpoint(path: string) {
  let session = false;
  let refreshCalls = 0;
  server.use(
    http.get(`${API}${path}`, () => (session ? ok() : unauthorized())),
    http.post(`${API}/api/v1/auth/refresh`, async () => {
      refreshCalls += 1;
      // Jeda agar request paralel sempat menunggu refresh yang sama.
      await new Promise((resolve) => setTimeout(resolve, 10));
      session = true;
      return HttpResponse.json({ data: { user: {} }, error: null, meta: {} });
    }),
  );
  return { refreshCalls: () => refreshCalls };
}

describe("apiRequest", () => {
  const requests: Request[] = [];

  beforeEach(() => {
    requests.length = 0;
    server.events.on("request:start", ({ request }) => {
      requests.push(request);
    });
  });

  afterEach(() => {
    server.events.removeAllListeners();
    vi.mocked(redirectToLogin).mockClear();
  });

  it("selalu mengirim cookie (credentials include)", async () => {
    server.use(http.get(`${API}/api/v1/x`, ok));
    await apiGet("/api/v1/x", okSchema);
    expect(requests[0]?.credentials).toBe("include");
  });

  it("mengirim body JSON dan Content-Type hanya bila ada body", async () => {
    server.use(http.post(`${API}/api/v1/x`, async ({ request }) => HttpResponse.json({ data: { ok: (await request.json()) !== null }, error: null, meta: {} })));
    await apiRequest("/api/v1/x", okSchema, { method: "POST", body: { a: 1 } });
    expect(requests[0]?.headers.get("content-type")).toBe("application/json");
  });

  it("refresh sekali lalu mengulang request setelah 401", async () => {
    const endpoint = protectedEndpoint("/api/v1/order/orders");
    await expect(apiGet("/api/v1/order/orders", okSchema)).resolves.toEqual({ data: { ok: true }, error: null, meta: {} });
    expect(endpoint.refreshCalls()).toBe(1);
    expect(requests.map((request) => new URL(request.url).pathname)).toEqual([
      "/api/v1/order/orders",
      "/api/v1/auth/refresh",
      "/api/v1/order/orders",
    ]);
    expect(requests[1]?.credentials).toBe("include");
    expect(redirectToLogin).not.toHaveBeenCalled();
  });

  it("request paralel yang 401 berbagi satu refresh", async () => {
    const endpoint = protectedEndpoint("/api/v1/order/orders");
    await Promise.all([
      apiGet("/api/v1/order/orders", okSchema),
      apiGet("/api/v1/order/orders", okSchema),
      apiGet("/api/v1/order/orders", okSchema),
    ]);
    expect(endpoint.refreshCalls()).toBe(1);
  });

  it("mengarahkan ke login bila refresh juga 401", async () => {
    server.use(
      http.get(`${API}/api/v1/auth/me`, () => unauthorized()),
      http.post(`${API}/api/v1/auth/refresh`, () => unauthorized("INVALID_REFRESH_TOKEN")),
    );
    const error = await apiGet("/api/v1/auth/me", okSchema).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "INVALID_REFRESH_TOKEN", status: 401 });
    expect(redirectToLogin).toHaveBeenCalledTimes(1);
  });

  it("tidak mengarahkan ke login bila refresh gagal karena server error", async () => {
    server.use(
      http.get(`${API}/api/v1/auth/me`, () => unauthorized()),
      http.post(`${API}/api/v1/auth/refresh`, () => new HttpResponse(null, { status: 503 })),
    );
    await expect(apiGet("/api/v1/auth/me", okSchema)).rejects.toMatchObject({ code: "HTTP_ERROR", status: 503 });
    expect(redirectToLogin).not.toHaveBeenCalled();
  });

  it("tidak mengulang lagi bila request ulang masih 401", async () => {
    let refreshCalls = 0;
    server.use(
      http.get(`${API}/api/v1/x`, () => unauthorized()),
      http.post(`${API}/api/v1/auth/refresh`, () => {
        refreshCalls += 1;
        return HttpResponse.json({ data: { user: {} }, error: null, meta: {} });
      }),
    );
    await expect(apiGet("/api/v1/x", okSchema)).rejects.toMatchObject({ code: "UNAUTHENTICATED", status: 401 });
    expect(refreshCalls).toBe(1);
    expect(requests).toHaveLength(3);
  });

  it("401 dari login tidak memicu refresh", async () => {
    server.use(http.post(`${API}/api/v1/auth/login`, () => unauthorized("INVALID_CREDENTIALS")));
    await expect(
      apiRequest("/api/v1/auth/login", okSchema, { method: "POST", body: { email: "a@b.c", password: "x" } }),
    ).rejects.toMatchObject({ code: "INVALID_CREDENTIALS", status: 401 });
    expect(requests).toHaveLength(1);
    expect(redirectToLogin).not.toHaveBeenCalled();
  });
});
