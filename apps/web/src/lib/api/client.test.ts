import { delay, http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { server } from "@/mocks/server";

import { redirectToLogin } from "./auth-redirect";
import { ApiError, apiGet, apiRequest } from "./client";
import { clearSession, getAccessToken, getRefreshToken, REFRESH_TOKEN_STORAGE_KEY, setSession } from "./token-store";

vi.mock("./auth-redirect", () => ({ redirectToLogin: vi.fn() }));

const API = "http://api.test";
const ORDERS = "/api/v1/order/orders";
const okSchema = z.object({ data: z.object({ ok: z.boolean() }), error: z.null(), meta: z.object({}) });
const ok = () => HttpResponse.json({ data: { ok: true }, error: null, meta: {} });
const unauthorized = (code = "UNAUTHENTICATED", message = "Token tidak valid") =>
  HttpResponse.json({ data: null, error: { code, message }, meta: {} }, { status: 401 });

const refreshToken = (n: number) => `refresh-${n}-aaaaaaaaaaaaaaaaaaaa`;
const sessionResponse = (n: number) =>
  HttpResponse.json({
    data: {
      user: { id: "u-1", name: "Budi", email: "budi@contoh.id", role: "USER", avatarUrl: null },
      accessToken: `access-${n}`,
      refreshToken: refreshToken(n),
      expiresIn: 900,
    },
    error: null,
    meta: {},
  });

function sentRefreshToken(body: unknown): unknown {
  return typeof body === "object" && body !== null && "refreshToken" in body ? body.refreshToken : undefined;
}

/** Simulasi sesi setelah reload: refresh token di storage, access token di memori kosong. */
function afterReload(n = 1) {
  window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, refreshToken(n));
}

/**
 * BE tiruan: endpoint terproteksi menerima access token terbaru saja; refresh merotasi
 * pasangan token dan menolak refresh token yang sudah dipakai.
 */
function fakeAuthServer() {
  const state = { n: 1, refreshBodies: [] as unknown[] };
  server.use(
    http.get(`${API}${ORDERS}`, ({ request }) =>
      request.headers.get("authorization") === `Bearer access-${state.n}` ? ok() : unauthorized(),
    ),
    http.post(`${API}/api/v1/auth/refresh`, async ({ request }) => {
      const body: unknown = await request.json();
      state.refreshBodies.push(body);
      // Jeda agar request paralel sempat menunggu refresh yang sama.
      await delay(10);
      if (sentRefreshToken(body) !== refreshToken(state.n)) {
        return unauthorized("INVALID_REFRESH_TOKEN", "Refresh token tidak valid");
      }
      state.n += 1;
      return sessionResponse(state.n);
    }),
  );
  return state;
}

describe("apiRequest", () => {
  const requests: Request[] = [];
  const paths = () => requests.map((request) => new URL(request.url).pathname);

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

  it("memasang Bearer dari memori dan tidak mengirim cookie", async () => {
    setSession({ accessToken: "access-1", refreshToken: refreshToken(1) });
    server.use(http.get(`${API}/api/v1/x`, ok));
    await apiGet("/api/v1/x", okSchema);
    expect(requests[0]?.headers.get("authorization")).toBe("Bearer access-1");
    expect(requests[0]?.credentials).toBe("omit");
  });

  it("tidak memasang Authorization bila belum ada access token", async () => {
    server.use(http.get(`${API}/api/v1/x`, ok));
    await apiGet("/api/v1/x", okSchema);
    expect(requests[0]?.headers.has("authorization")).toBe(false);
  });

  it("mengirim body JSON dan Content-Type hanya bila ada body", async () => {
    server.use(http.post(`${API}/api/v1/x`, async ({ request }) => HttpResponse.json({ data: { ok: (await request.json()) !== null }, error: null, meta: {} })));
    await apiRequest("/api/v1/x", okSchema, { method: "POST", body: { a: 1 } });
    expect(requests[0]?.headers.get("content-type")).toBe("application/json");
  });

  it("setelah reload: 401 memicu refresh dengan body lalu mengulang dengan token baru", async () => {
    const be = fakeAuthServer();
    afterReload();

    await expect(apiGet(ORDERS, okSchema)).resolves.toEqual({ data: { ok: true }, error: null, meta: {} });

    expect(paths()).toEqual([ORDERS, "/api/v1/auth/refresh", ORDERS]);
    expect(be.refreshBodies).toEqual([{ refreshToken: refreshToken(1) }]);
    expect(requests[1]?.headers.has("authorization")).toBe(false);
    expect(requests[2]?.headers.get("authorization")).toBe("Bearer access-2");
    // Rotasi: pasangan baru tersimpan, token lama tidak dipakai lagi.
    expect(getAccessToken()).toBe("access-2");
    expect(getRefreshToken()).toBe(refreshToken(2));
    expect(redirectToLogin).not.toHaveBeenCalled();
  });

  it("access token kedaluwarsa memakai refresh token hasil rotasi sebelumnya", async () => {
    const be = fakeAuthServer();
    afterReload();
    await apiGet(ORDERS, okSchema);
    // BE menganggap access-2 kedaluwarsa.
    be.n = 2;
    setSession({ accessToken: "access-expired", refreshToken: refreshToken(2) });

    await apiGet(ORDERS, okSchema);
    expect(be.refreshBodies).toEqual([{ refreshToken: refreshToken(1) }, { refreshToken: refreshToken(2) }]);
    expect(getRefreshToken()).toBe(refreshToken(3));
  });

  it("request paralel yang 401 berbagi satu refresh", async () => {
    const be = fakeAuthServer();
    afterReload();
    await Promise.all([apiGet(ORDERS, okSchema), apiGet(ORDERS, okSchema), apiGet(ORDERS, okSchema)]);
    expect(be.refreshBodies).toHaveLength(1);
    expect(redirectToLogin).not.toHaveBeenCalled();
  });

  it("refresh 401: token dihapus lalu mengarahkan ke login", async () => {
    setSession({ accessToken: "access-1", refreshToken: refreshToken(1) });
    server.use(
      http.get(`${API}/api/v1/auth/me`, () => unauthorized()),
      http.post(`${API}/api/v1/auth/refresh`, () => unauthorized("INVALID_REFRESH_TOKEN", "Refresh token tidak valid")),
    );
    const error = await apiGet("/api/v1/auth/me", okSchema).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "INVALID_REFRESH_TOKEN", status: 401 });
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(redirectToLogin).toHaveBeenCalledTimes(1);
  });

  it("tanpa refresh token: tidak memanggil refresh dan langsung ke login", async () => {
    server.use(http.get(`${API}/api/v1/auth/me`, () => unauthorized()));
    await expect(apiGet("/api/v1/auth/me", okSchema)).rejects.toMatchObject({ code: "UNAUTHENTICATED", status: 401 });
    expect(paths()).toEqual(["/api/v1/auth/me"]);
    expect(redirectToLogin).toHaveBeenCalledTimes(1);
  });

  it("refresh gagal karena server error: token tetap dan tidak ke login", async () => {
    afterReload();
    server.use(
      http.get(`${API}/api/v1/auth/me`, () => unauthorized()),
      http.post(`${API}/api/v1/auth/refresh`, () => new HttpResponse(null, { status: 503 })),
    );
    await expect(apiGet("/api/v1/auth/me", okSchema)).rejects.toMatchObject({ code: "HTTP_ERROR", status: 503 });
    expect(getRefreshToken()).toBe(refreshToken(1));
    expect(redirectToLogin).not.toHaveBeenCalled();
  });

  it("tidak mengulang lagi bila request ulang masih 401", async () => {
    afterReload();
    let refreshCalls = 0;
    server.use(
      http.get(`${API}/api/v1/x`, () => unauthorized()),
      http.post(`${API}/api/v1/auth/refresh`, () => {
        refreshCalls += 1;
        return sessionResponse(2);
      }),
    );
    await expect(apiGet("/api/v1/x", okSchema)).rejects.toMatchObject({ code: "UNAUTHENTICATED", status: 401 });
    expect(refreshCalls).toBe(1);
    expect(requests).toHaveLength(3);
  });

  it("401 dari login tidak memicu refresh dan tidak mengirim Bearer", async () => {
    setSession({ accessToken: "access-old", refreshToken: refreshToken(1) });
    server.use(http.post(`${API}/api/v1/auth/login`, () => unauthorized("INVALID_CREDENTIALS")));
    await expect(
      apiRequest("/api/v1/auth/login", okSchema, { method: "POST", body: { email: "a@b.c", password: "x" } }),
    ).rejects.toMatchObject({ code: "INVALID_CREDENTIALS", status: 401 });
    expect(requests).toHaveLength(1);
    expect(requests[0]?.headers.has("authorization")).toBe(false);
    expect(redirectToLogin).not.toHaveBeenCalled();
  });

  it("refresh ditolak karena tab lain sudah merotasi: diulang sekali dengan token terbaru", async () => {
    afterReload();
    const bodies: unknown[] = [];
    server.use(
      http.get(`${API}${ORDERS}`, ({ request }) =>
        request.headers.get("authorization") === "Bearer access-3" ? ok() : unauthorized(),
      ),
      http.post(`${API}/api/v1/auth/refresh`, async ({ request }) => {
        const body: unknown = await request.json();
        bodies.push(body);
        if (sentRefreshToken(body) === refreshToken(1)) {
          // Tab lain memakai token yang sama lebih dulu dan menyimpan hasil rotasinya.
          window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, refreshToken(2));
          return unauthorized("INVALID_REFRESH_TOKEN", "Refresh token sudah digunakan");
        }
        return sessionResponse(3);
      }),
    );

    await expect(apiGet(ORDERS, okSchema)).resolves.toBeDefined();
    expect(bodies).toEqual([{ refreshToken: refreshToken(1) }, { refreshToken: refreshToken(2) }]);
    expect(getRefreshToken()).toBe(refreshToken(3));
    expect(redirectToLogin).not.toHaveBeenCalled();
  });

  it("memakai Web Locks dan membaca ulang refresh token di dalam lock", async () => {
    const be = fakeAuthServer();
    afterReload();
    const request = vi.fn(async (_name: string, task: () => Promise<void>) => {
      // Selama menunggu lock, tab lain merotasi token.
      be.n = 2;
      window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, refreshToken(2));
      return task();
    });
    Object.defineProperty(navigator, "locks", { value: { request }, configurable: true });
    try {
      await apiGet(ORDERS, okSchema);
    } finally {
      Reflect.deleteProperty(navigator, "locks");
    }
    expect(request).toHaveBeenCalledWith("jasakita-auth-refresh", expect.any(Function));
    expect(be.refreshBodies).toEqual([{ refreshToken: refreshToken(2) }]);
    expect(getRefreshToken()).toBe(refreshToken(3));
  });

  it("refresh yang selesai setelah logout tidak menghidupkan sesi lagi", async () => {
    afterReload();
    server.use(
      http.get(`${API}${ORDERS}`, () => unauthorized()),
      http.post(`${API}/api/v1/auth/refresh`, () => {
        // Logout terjadi saat refresh masih berjalan.
        clearSession();
        return sessionResponse(2);
      }),
    );
    await expect(apiGet(ORDERS, okSchema)).rejects.toMatchObject({ code: "SESSION_EXPIRED", status: 401 });
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
  });

  it("token tidak bocor ke pesan error", async () => {
    const secretRefresh = "secret-refresh-zzzzzzzzzzzzzzzzzz";
    const leaks = (error: unknown) => {
      expect(error).toBeInstanceOf(ApiError);
      const text = error instanceof Error ? `${error.message} ${error.stack ?? ""} ${JSON.stringify(error)}` : "";
      expect(text).not.toContain("secret");
    };

    // Respons refresh rusak yang memuat token.
    setSession({ accessToken: "secret-access-1", refreshToken: secretRefresh });
    server.use(
      http.get(`${API}${ORDERS}`, () => unauthorized()),
      http.post(`${API}/api/v1/auth/refresh`, () =>
        HttpResponse.json({ data: { accessToken: "secret-access-2" }, error: null, meta: {} }),
      ),
    );
    leaks(await apiGet(ORDERS, okSchema).catch((caught: unknown) => caught));

    // Refresh ditolak.
    server.use(http.post(`${API}/api/v1/auth/refresh`, () => unauthorized("INVALID_REFRESH_TOKEN", "Refresh token tidak valid")));
    leaks(await apiGet(ORDERS, okSchema).catch((caught: unknown) => caught));

    // Jaringan putus saat refresh.
    setSession({ accessToken: "secret-access-1", refreshToken: secretRefresh });
    server.use(http.post(`${API}/api/v1/auth/refresh`, () => HttpResponse.error()));
    leaks(await apiGet(ORDERS, okSchema).catch((caught: unknown) => caught));
  });
});
