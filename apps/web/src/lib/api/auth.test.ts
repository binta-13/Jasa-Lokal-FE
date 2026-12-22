import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { API, authOk, testTokens, testUser } from "@/components/features/auth/auth-test-utils";
import { server } from "@/mocks/server";

import { getPostLoginPath, login, logout, registerAccount } from "./auth";
import { getAccessToken, getRefreshToken, REFRESH_TOKEN_STORAGE_KEY, setSession } from "./token-store";

const LOGOUT = `${API}/api/v1/auth/logout`;
const noContent = () => new HttpResponse(null, { status: 204 });
const unauthorized = () =>
  HttpResponse.json({ data: null, error: { code: "UNAUTHENTICATED", message: "Token tidak valid" }, meta: {} }, { status: 401 });

describe("getPostLoginPath", () => {
  it("memakai path internal dari ?next=", () => {
    expect(getPostLoginPath("?next=%2Fcari%3Fq%3Dac")).toBe("/cari?q=ac");
  });

  it("jatuh ke /dashboard bila next kosong, eksternal, atau halaman auth", () => {
    for (const search of [
      "",
      "?next=",
      "?next=https%3A%2F%2Fevil.com",
      "?next=%2F%2Fevil.com",
      "?next=%2F%5Cevil.com",
      "?next=%2Flogin",
      "?next=%2Fregister",
    ]) {
      expect(getPostLoginPath(search)).toBe("/dashboard");
    }
  });
});

describe("login dan register", () => {
  it.each([
    ["login", () => login({ email: "budi@contoh.id", password: "rahasia123" })],
    [
      "register",
      () => registerAccount({ name: "Budi", email: "budi@contoh.id", phone: "081234567890", password: "rahasia123" }),
    ],
  ])("%s menyimpan sesi dan hanya mengembalikan user", async (path, run) => {
    server.use(http.post(`${API}/api/v1/auth/${path}`, () => authOk(path === "register" ? 201 : 200)));

    const user = await run();

    // Hasil ini menjadi data mutation (query cache): tidak boleh memuat token.
    expect(user).toEqual(testUser);
    expect(JSON.stringify(user)).not.toContain(testTokens.accessToken);
    expect(getAccessToken()).toBe(testTokens.accessToken);
    expect(getRefreshToken()).toBe(testTokens.refreshToken);
  });

  it("respons tanpa token ditolak dan tidak menyimpan sesi", async () => {
    server.use(http.post(`${API}/api/v1/auth/login`, () => HttpResponse.json({ data: { user: testUser }, error: null, meta: {} })));
    await expect(login({ email: "budi@contoh.id", password: "rahasia123" })).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
    expect(getRefreshToken()).toBeNull();
  });
});

describe("logout", () => {
  const requests: { authorization: string | null; body: unknown }[] = [];

  beforeEach(() => {
    requests.length = 0;
  });

  afterEach(() => {
    server.events.removeAllListeners();
  });

  function mockLogout(respond: () => Response) {
    server.use(
      http.post(LOGOUT, async ({ request }) => {
        requests.push({ authorization: request.headers.get("authorization"), body: await request.json() });
        return respond();
      }),
    );
  }

  it("mengirim Bearer dan refresh token perangkat ini lalu membersihkan sesi", async () => {
    setSession(testTokens);
    mockLogout(noContent);

    await logout();

    expect(requests).toEqual([
      { authorization: `Bearer ${testTokens.accessToken}`, body: { refreshToken: testTokens.refreshToken } },
    ]);
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
  });

  it.each([
    ["server error", () => HttpResponse.json({ data: null, error: { code: "INTERNAL_ERROR", message: "x" }, meta: {} }, { status: 500 })],
    ["jaringan putus", () => HttpResponse.error()],
  ])("tetap membersihkan sesi bila BE gagal (%s)", async (_label, respond) => {
    setSession(testTokens);
    server.use(http.post(LOGOUT, respond));

    await expect(logout()).rejects.toBeDefined();
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
  });

  it("setelah reload: refresh dulu lalu logout dengan token hasil rotasi", async () => {
    window.localStorage.setItem(REFRESH_TOKEN_STORAGE_KEY, testTokens.refreshToken);
    const rotated = { accessToken: "access-2", refreshToken: "refresh-2-aaaaaaaaaaaaaaaaaaaa" };
    mockLogout(() => (requests.length === 1 ? unauthorized() : noContent()));
    server.use(
      http.post(`${API}/api/v1/auth/refresh`, () =>
        HttpResponse.json({ data: { user: testUser, ...rotated, expiresIn: 900 }, error: null, meta: {} }),
      ),
    );

    await logout();

    expect(requests).toEqual([
      { authorization: null, body: { refreshToken: testTokens.refreshToken } },
      { authorization: "Bearer access-2", body: { refreshToken: rotated.refreshToken } },
    ]);
    expect(getRefreshToken()).toBeNull();
  });

  it("refresh juga gagal: sesi tetap dibersihkan", async () => {
    setSession(testTokens);
    mockLogout(unauthorized);
    server.use(
      http.post(`${API}/api/v1/auth/refresh`, () =>
        HttpResponse.json(
          { data: null, error: { code: "INVALID_REFRESH_TOKEN", message: "Refresh token tidak valid" }, meta: {} },
          { status: 401 },
        ),
      ),
    );

    await expect(logout()).rejects.toMatchObject({ status: 401 });
    expect(getRefreshToken()).toBeNull();
  });

  it("tanpa refresh token tidak memanggil BE", async () => {
    mockLogout(noContent);
    await logout();
    expect(requests).toHaveLength(0);
  });
});
