import { describe, expect, it } from "vitest";

import { ApiError } from "@/lib/api/client";

import { describeReviewError } from "./review-errors";

const retry = (text: string) => ({ kind: "retry", message: expect.stringContaining(text) });

describe("describeReviewError", () => {
  it.each([
    ["REVIEW_EXISTS", 409, { kind: "load", alreadyReviewed: true }],
    ["INVALID_RESPONSE", 201, { kind: "load", alreadyReviewed: false }],
    ["REVIEW_NOT_ELIGIBLE", 409, retry("Coba lagi beberapa saat")],
    ["VALIDATION_ERROR", 400, retry("Periksa rating dan komentar")],
    ["INVALID_RATING", 400, retry("Periksa rating dan komentar")],
    ["FORBIDDEN", 403, retry("tidak dapat mengulas")],
    ["NETWORK_ERROR", null, retry("Periksa koneksi")],
    ["RATE_LIMITED", 429, retry("Terlalu banyak permintaan")],
    ["UPSTREAM_UNAVAILABLE", 503, retry("belum terkirim")],
    ["UNAUTHENTICATED", 401, { kind: "silent" }],
  ])("%s (%s)", (code, status, expected) => {
    const result = describeReviewError(new ApiError(code, "pesan dari BE", status));
    expect(result).toMatchObject(expected);
    expect(JSON.stringify(result)).not.toContain("pesan dari BE");
  });

  it("error yang bukan ApiError memakai pesan umum", () => {
    expect(describeReviewError(new Error("x"))).toMatchObject(retry("belum terkirim"));
  });
});
