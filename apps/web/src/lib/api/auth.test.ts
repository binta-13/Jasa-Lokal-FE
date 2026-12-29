import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { API, authError, authOk, testUser } from "@/components/features/auth/auth-test-utils";
import { server } from "@/mocks/server";

import { getPostLoginPath, login, logout, registerAccount } from "./auth";

const LOGOUT = `${API}/api/v1/auth/logout`;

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
  ])("%s menerima respons tanpa token dan mengembalikan user", async (path, run) => {
    server.use(http.post(`${API}/api/v1/auth/${path}`, () => authOk(path === "register" ? 201 : 200)));

    await expect(run()).resolves.toEqual(testUser);
  });

  it("token yang masih dikirim BE lama tidak ikut ke hasil (query cache)", async () => {
    server.use(
      http.post(`${API}/api/v1/auth/login`, () =>
        HttpResponse.json({ data: { user: testUser, expiresIn: 900, accessToken: "rahasia" }, error: null, meta: {} }),
      ),
    );
    await expect(login({ email: "budi@contoh.id", password: "rahasia123" })).resolves.toEqual(testUser);
  });
});

describe("logout", () => {
  it("POST tanpa body dan menerima 204", async () => {
    const bodies: string[] = [];
    server.use(
      http.post(LOGOUT, async ({ request }) => {
        bodies.push(await request.text());
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await expect(logout()).resolves.toBeUndefined();
    expect(bodies).toEqual([""]);
  });

  it.each([
    ["server error", () => authError(500, "INTERNAL_ERROR", "x"), "INTERNAL_ERROR"],
    ["jaringan putus", () => HttpResponse.error(), "NETWORK_ERROR"],
  ])("gagal (%s): error diteruskan karena cookie masih ada", async (_label, respond, code) => {
    server.use(http.post(LOGOUT, respond));
    await expect(logout()).rejects.toMatchObject({ code });
  });
});
