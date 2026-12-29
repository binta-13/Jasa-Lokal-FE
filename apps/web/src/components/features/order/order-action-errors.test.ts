import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api/client";

import { describeOrderActionError } from "./order-action-errors";

const GENERIC = { kind: "retry", message: "Aksi belum berhasil. Coba lagi beberapa saat lagi." };
const CHANGED = { kind: "closed", title: "Status pesanan sudah berubah" };

describe("describeOrderActionError", () => {
  it.each([
    ["CONFLICT", 409, CHANGED],
    ["ORDER_INVALID_TRANSITION", 409, CHANGED],
    ["FORBIDDEN", 403, { kind: "closed", title: "Aksi tidak diizinkan" }],
    ["NOT_FOUND", 404, { kind: "closed", title: "Pesanan tidak ditemukan" }],
    ["INVALID_RESPONSE", 200, { kind: "closed", title: "Aksi mungkin sudah berhasil" }],
    ["NETWORK_ERROR", null, { kind: "retry", message: expect.stringContaining("Periksa koneksi") }],
    ["TIMEOUT", null, { kind: "retry", message: expect.stringContaining("Aksi mungkin sudah berhasil") }],
    ["RATE_LIMITED", 429, { kind: "retry", message: expect.stringContaining("Terlalu banyak permintaan") }],
    ["INTERNAL_ERROR", 500, GENERIC],
    ["UPSTREAM_UNAVAILABLE", 503, GENERIC],
    ["constructor", 400, GENERIC],
  ])("%s (%s)", (code, status, expected) => {
    const result = describeOrderActionError(new ApiError(code, "pesan dari BE", status));
    expect(result).toMatchObject(expected);
    expect(JSON.stringify(result)).not.toContain("pesan dari BE");
  });

  it.each(["UNAUTHENTICATED", "SESSION_EXPIRED", "INVALID_RESPONSE"])("401 %s diam", (code) => {
    expect(describeOrderActionError(new ApiError(code, "pesan dari BE", 401))).toEqual({ kind: "silent" });
  });

  it("error non-API jatuh ke pesan umum", () => {
    expect(describeOrderActionError(new Error("boom"))).toEqual(GENERIC);
    expect(describeOrderActionError(undefined)).toEqual(GENERIC);
  });
});
