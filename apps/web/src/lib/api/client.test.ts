import { delay, http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { server } from "@/mocks/server";

import { login, logout } from "./auth";
import { redirectToLogin } from "./auth-redirect";
import { ApiError, apiGet, apiRequest, AUTH_TIMEOUT_MS } from "./client";

vi.mock("./auth-redirect", () => ({ redirectToLogin: vi.fn() }));

const API = "http://api.test";
const ORDERS = "/api/v1/order/orders";
const LOGIN = "/api/v1/auth/login";
const REFRESH = "/api/v1/auth/refresh";
const LOGOUT = "/api/v1/auth/logout";
const okSchema = z.object({ data: z.object({ ok: z.boolean() }), error: z.null(), meta: z.object({}) });
const okBody = { data: { ok: true }, error: null, meta: {} };
const ok = () => HttpResponse.json(okBody);
const unauthorized = (code = "UNAUTHENTICATED", message = "Token tidak valid") =>
  HttpResponse.json({ data: null, error: { code, message }, meta: {} }, { status: 401 });
const session = () =>
  HttpResponse.json({
    data: { user: { id: "u-1", name: "Budi", email: "budi@contoh.id", role: "USER", avatarUrl: null }, expiresIn: 900 },
    error: null,
    meta: {},
  });
const credentials = { email: "budi@contoh.id", password: "rahasia123" };

/**
 * BE tiruan. Cookie httpOnly tidak terlihat dari JS maupun MSW di jsdom, jadi isi "cookie jar"
 * browser dicatat di sini: `refresh` ikut terbaca saat request tiba dan diganti saat respons
 * dikirim, sehingga refresh paralel terdeteksi sebagai pemakaian ulang token seperti di BE.
 */
function fakeAuthServer({ access = false, refresh = 1 as number | null } = {}) {
  const state = { access, refresh, used: new Set<number>(), reused: false, log: [] as string[] };
  server.use(
    http.get(`${API}${ORDERS}`, () => (state.access ? ok() : unauthorized())),
    http.post(`${API}${REFRESH}`, async () => {
      const token = state.refresh;
      state.log.push("refresh:start");
      if (token !== null && state.used.has(token)) state.reused = true;
      const valid = token !== null && !state.reused;
      if (valid) state.used.add(token);
      // Jeda agar request paralel sempat menunggu refresh yang sama.
      await delay(20);
      state.log.push("refresh:end");
      state.access = valid;
      state.refresh = valid ? token + 1 : null;
      return valid ? session() : unauthorized("INVALID_REFRESH_TOKEN", "Refresh token tidak valid");
    }),
    http.post(`${API}${LOGOUT}`, () => {
      state.log.push("logout");
      state.access = false;
      state.refresh = null;
      return new HttpResponse(null, { status: 204 });
    }),
    http.post(`${API}${LOGIN}`, () => {
      state.log.push("login");
      state.access = true;
      state.refresh = 100;
      return session();
    }),
  );
  return state;
}

describe("apiRequest", () => {
  const requests: Request[] = [];
  const bodies: Promise<string>[] = [];
  const paths = () => requests.map((request) => new URL(request.url).pathname);

  beforeEach(() => {
    requests.length = 0;
    bodies.length = 0;
    server.events.on("request:start", ({ request }) => {
      requests.push(request);
      bodies.push(request.clone().text());
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    server.events.removeAllListeners();
    vi.mocked(redirectToLogin).mockClear();
  });

  it("semua request mengirim cookie dan tidak pernah memakai Authorization", async () => {
    fakeAuthServer();
    await login(credentials);
    await apiGet(ORDERS, okSchema);
    await logout();
    await expect(apiGet(ORDERS, okSchema)).rejects.toMatchObject({ status: 401 });

    expect(paths()).toEqual([LOGIN, ORDERS, LOGOUT, ORDERS, REFRESH]);
    for (const request of requests) {
      expect(request.credentials).toBe("include");
      expect(request.headers.has("authorization")).toBe(false);
    }
  });

  it("mengirim body JSON dan Content-Type hanya bila ada body", async () => {
    server.use(http.post(`${API}/api/v1/x`, ok));
    await apiRequest("/api/v1/x", okSchema, { method: "POST", body: { a: 1 } });
    await apiRequest("/api/v1/x", okSchema, { method: "POST" });
    expect(requests.map((request) => request.headers.get("content-type"))).toEqual(["application/json", null]);
    expect(await Promise.all(bodies)).toEqual(['{"a":1}', ""]);
  });

  it("401 memicu refresh tanpa body lalu mengulang request sekali", async () => {
    fakeAuthServer();
    await expect(apiGet(ORDERS, okSchema)).resolves.toEqual(okBody);
    expect(paths()).toEqual([ORDERS, REFRESH, ORDERS]);
    expect(await bodies[1]).toBe("");
    expect(redirectToLogin).not.toHaveBeenCalled();
  });

  it("request paralel yang 401 berbagi satu refresh", async () => {
    const be = fakeAuthServer();
    await Promise.all([apiGet(ORDERS, okSchema), apiGet(ORDERS, okSchema), apiGet(ORDERS, okSchema)]);
    expect(paths().filter((path) => path === REFRESH)).toHaveLength(1);
    expect(be.reused).toBe(false);
  });

  it("refresh berikutnya tetap bisa dilakukan setelah yang pertama selesai", async () => {
    const be = fakeAuthServer();
    await apiGet(ORDERS, okSchema);
    be.access = false;
    await apiGet(ORDERS, okSchema);
    expect(be.refresh).toBe(3);
    expect(be.reused).toBe(false);
  });

  it("refresh 401: mengarahkan ke login", async () => {
    fakeAuthServer({ refresh: null });
    const error = await apiGet(ORDERS, okSchema).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ code: "INVALID_REFRESH_TOKEN", status: 401 });
    expect(paths()).toEqual([ORDERS, REFRESH]);
    expect(redirectToLogin).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["5xx", () => new HttpResponse(null, { status: 503 }), { code: "HTTP_ERROR", status: 503 }],
    ["jaringan putus", () => HttpResponse.error(), { code: "NETWORK_ERROR", status: null }],
  ])("refresh gagal karena %s: bukan sesi habis, tidak ke login", async (_label, respond, expected) => {
    server.use(http.get(`${API}${ORDERS}`, () => unauthorized()), http.post(`${API}${REFRESH}`, respond));
    await expect(apiGet(ORDERS, okSchema)).rejects.toMatchObject(expected);
    expect(redirectToLogin).not.toHaveBeenCalled();
  });

  it("refresh menggantung: gagal di batas waktu, tidak ke login, dan antrean terbuka lagi", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let refreshing = () => {};
    const received = new Promise<void>((resolve) => (refreshing = resolve));
    server.use(
      http.get(`${API}${ORDERS}`, () => unauthorized()),
      http.post(`${API}${REFRESH}`, () => {
        refreshing();
        return new Promise<never>(() => {});
      }),
    );
    const outcome = expect(apiGet(ORDERS, okSchema)).rejects.toMatchObject({ code: "NETWORK_ERROR", status: null });
    await received;
    await vi.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);
    await outcome;
    expect(redirectToLogin).not.toHaveBeenCalled();

    vi.useRealTimers();
    fakeAuthServer();
    await expect(apiGet(ORDERS, okSchema)).resolves.toEqual(okBody);
  });

  it("tidak mengulang lagi bila request ulang masih 401", async () => {
    server.use(http.get(`${API}${ORDERS}`, () => unauthorized()), http.post(`${API}${REFRESH}`, session));
    await expect(apiGet(ORDERS, okSchema)).rejects.toMatchObject({ code: "UNAUTHENTICATED", status: 401 });
    expect(paths()).toEqual([ORDERS, REFRESH, ORDERS]);
  });

  it("401 dari login tidak memicu refresh", async () => {
    server.use(http.post(`${API}${LOGIN}`, () => unauthorized("INVALID_CREDENTIALS")));
    await expect(login(credentials)).rejects.toMatchObject({ code: "INVALID_CREDENTIALS", status: 401 });
    expect(paths()).toEqual([LOGIN]);
    expect(redirectToLogin).not.toHaveBeenCalled();
  });

  it("di server (SSR) 401 tidak memicu refresh", async () => {
    server.use(http.get(`${API}${ORDERS}`, () => unauthorized()));
    vi.stubGlobal("window", undefined);
    await expect(apiGet(ORDERS, okSchema)).rejects.toMatchObject({ code: "UNAUTHENTICATED", status: 401 });
    expect(paths()).toEqual([ORDERS]);
    expect(redirectToLogin).not.toHaveBeenCalled();
  });

  describe("urutan request yang mengubah cookie", () => {
    /** Mulai request yang 401 dan tunggu sampai refresh-nya tiba di BE (belum dijawab). */
    async function startRefresh(be: { log: string[] }) {
      const settled = apiGet(ORDERS, okSchema).then(
        () => undefined,
        () => undefined,
      );
      await vi.waitFor(() => expect(be.log).toEqual(["refresh:start"]), { interval: 1 });
      return { settled };
    }

    it("logout menunggu refresh selesai, dan sesi tidak hidup lagi setelahnya", async () => {
      const be = fakeAuthServer();
      const { settled } = await startRefresh(be);
      await logout();
      await settled;

      expect(be.log.slice(0, 3)).toEqual(["refresh:start", "refresh:end", "logout"]);
      expect(be).toMatchObject({ access: false, refresh: null, reused: false });
    });

    it("401 selama logout: refresh antre di belakangnya lalu ke login", async () => {
      const be = fakeAuthServer();
      await Promise.all([logout(), apiGet(ORDERS, okSchema).catch(() => undefined)]);
      expect(be.log).toEqual(["logout", "refresh:start", "refresh:end"]);
      expect(be).toMatchObject({ access: false, refresh: null });
      expect(redirectToLogin).toHaveBeenCalled();
    });

    it("login menunggu refresh sehingga cookie baru tidak tertimpa", async () => {
      const be = fakeAuthServer({ refresh: null });
      const { settled } = await startRefresh(be);
      await login(credentials);
      await settled;
      expect(be.log).toEqual(["refresh:start", "refresh:end", "login"]);
      expect(be).toMatchObject({ access: true, refresh: 100 });
    });

    it("memakai satu nama Web Locks untuk refresh, login, dan logout", async () => {
      fakeAuthServer();
      const request = vi.fn((_name: string, task: () => Promise<unknown>) => task());
      Object.defineProperty(navigator, "locks", { value: { request }, configurable: true });
      try {
        await apiGet(ORDERS, okSchema);
        await logout();
        await login(credentials);
      } finally {
        Reflect.deleteProperty(navigator, "locks");
      }
      expect(request.mock.calls.map(([name]) => name)).toEqual(Array(3).fill("jasakita-auth-refresh"));
    });
  });
});
