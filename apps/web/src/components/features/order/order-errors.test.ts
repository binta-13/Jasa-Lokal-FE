import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api/client";

import { describeOrderError } from "./order-errors";

const apiError = (code: string, status: number | null) => new ApiError(code, "pesan dari BE", status);

describe("describeOrderError", () => {
  it.each([
    ["INVALID_SCHEDULE", 400, { kind: "field", field: "scheduledAt" }],
    ["VALIDATION_ERROR", 400, { kind: "retry" }],
    ["PROVIDER_MISMATCH", 400, { kind: "blocking", action: "reload-service" }],
    ["SERVICE_INACTIVE", 409, { kind: "blocking", action: "search-other" }],
    ["PROVIDER_NOT_VERIFIED", 409, { kind: "blocking" }],
    ["INVALID_PRICE", 422, { kind: "blocking" }],
    ["NOT_FOUND", 404, { kind: "blocking", action: "search-other" }],
    ["FORBIDDEN", 403, { kind: "blocking" }],
    ["NETWORK_ERROR", null, { kind: "retry" }],
    ["INTERNAL_ERROR", 500, { kind: "retry" }],
    ["HTTP_ERROR", 502, { kind: "retry" }],
  ])("%s (%s) -> %o", (code, status, expected) => {
    const result = describeOrderError(apiError(code, status));
    expect(result).toMatchObject(expected);
    // Pesan selalu dari FE (bahasa Indonesia), bukan teks BE.
    if ("message" in result) {
      expect(result.message).not.toBe("pesan dari BE");
      expect(result.message.length).toBeGreaterThan(0);
    }
  });

  it("INVALID_RESPONSE memblokir kirim ulang karena order mungkin sudah dibuat", () => {
    expect(describeOrderError(apiError("INVALID_RESPONSE", 201))).toEqual({
      kind: "blocking",
      message: "Pesanan mungkin sudah dibuat. Periksa dulu sebelum mengirim ulang.",
    });
  });

  it("401 diam karena client API sudah refresh atau redirect ke login", () => {
    expect(describeOrderError(apiError("UNAUTHENTICATED", 401))).toEqual({ kind: "silent" });
    expect(describeOrderError(apiError("SESSION_EXPIRED", 401))).toEqual({ kind: "silent" });
  });

  it("error non-API dan kode yang menyerupai properti objek jatuh ke pesan umum", () => {
    expect(describeOrderError(new Error("boom"))).toMatchObject({ kind: "retry" });
    expect(describeOrderError(apiError("constructor", 400))).toMatchObject({ kind: "retry" });
  });

  it("memakai pesan ramah untuk jadwal dan layanan nonaktif", () => {
    expect(describeOrderError(apiError("INVALID_SCHEDULE", 400))).toHaveProperty(
      "message",
      "Jadwal harus di masa depan. Pilih tanggal dan jam lain.",
    );
    expect(describeOrderError(apiError("SERVICE_INACTIVE", 409))).toHaveProperty(
      "message",
      "Layanan ini sedang tidak tersedia untuk dipesan.",
    );
  });
});
