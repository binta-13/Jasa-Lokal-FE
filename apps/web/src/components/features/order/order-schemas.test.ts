import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ADDRESS_MAX,
  earliestSchedule,
  minScheduleValue,
  NOTES_MAX,
  orderFormSchema,
  parseLocalDateTime,
  toCreateOrderInput,
  toScheduledAtIso,
} from "./order-schemas";

// Waktu lokal (zona mana pun yang dipakai test runner): 22 Des 2026 10:00:30.
const NOW = new Date(2026, 11, 22, 10, 0, 30);

const valid = { scheduledAt: "2026-12-23T10:00", address: "Jl. Merdeka No. 1, Bandung", notes: "" };

function issuesOf(input: unknown) {
  const result = orderFormSchema.safeParse(input);
  return result.success ? {} : Object.fromEntries(result.error.issues.map((issue) => [issue.path[0], issue.message]));
}

describe("orderFormSchema", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  it("menerima isian valid dan men-trim alamat serta catatan", () => {
    const result = orderFormSchema.parse({ ...valid, address: "  Jl. Merdeka 1  ", notes: "  Bawa tangga  " });
    expect(result).toEqual({ scheduledAt: valid.scheduledAt, address: "Jl. Merdeka 1", notes: "Bawa tangga" });
  });

  it("memberi satu pesan jelas untuk jadwal kosong, tidak valid, atau lampau", () => {
    expect(issuesOf({ ...valid, scheduledAt: "" })).toEqual({ scheduledAt: "Pilih tanggal dan jam layanan." });
    expect(issuesOf({ ...valid, scheduledAt: "besok" })).toEqual({ scheduledAt: "Format tanggal dan jam tidak valid." });
    expect(issuesOf({ ...valid, scheduledAt: "2026-02-30T10:00" })).toEqual({
      scheduledAt: "Format tanggal dan jam tidak valid.",
    });
    const past = "Jadwal harus setelah waktu sekarang. Pilih tanggal dan jam lain.";
    expect(issuesOf({ ...valid, scheduledAt: "2026-12-21T10:00" })).toEqual({ scheduledAt: past });
    // Menit yang sedang berjalan sudah lewat (BE menolak jadwal <= waktu server).
    expect(issuesOf({ ...valid, scheduledAt: "2026-12-22T10:00" })).toEqual({ scheduledAt: past });
    expect(issuesOf({ ...valid, scheduledAt: "2026-12-22T10:01" })).toEqual({});
  });

  it("memakai waktu saat validasi, bukan saat schema dibuat", () => {
    expect(issuesOf({ ...valid, scheduledAt: "2026-12-22T10:05" })).toEqual({});
    vi.setSystemTime(new Date(2026, 11, 22, 10, 6));
    expect(issuesOf({ ...valid, scheduledAt: "2026-12-22T10:05" })).toHaveProperty("scheduledAt");
  });

  it("membatasi alamat 5-500 karakter setelah trim", () => {
    expect(issuesOf({ ...valid, address: "  abcd  " })).toEqual({ address: "Alamat minimal 5 karakter." });
    expect(issuesOf({ ...valid, address: "abcde" })).toEqual({});
    expect(issuesOf({ ...valid, address: "a".repeat(ADDRESS_MAX) })).toEqual({});
    expect(issuesOf({ ...valid, address: "a".repeat(ADDRESS_MAX + 1) })).toEqual({ address: "Alamat maksimal 500 karakter." });
  });

  it("membatasi catatan maksimal 1000 karakter dan boleh kosong", () => {
    expect(issuesOf({ ...valid, notes: "" })).toEqual({});
    expect(issuesOf({ ...valid, notes: "a".repeat(NOTES_MAX) })).toEqual({});
    expect(issuesOf({ ...valid, notes: "a".repeat(NOTES_MAX + 1) })).toEqual({ notes: "Catatan maksimal 1000 karakter." });
  });
});

describe("jadwal paling awal", () => {
  it("adalah menit penuh setelah sekarang", () => {
    expect(earliestSchedule(NOW)).toEqual(new Date(2026, 11, 22, 10, 1));
    expect(earliestSchedule(new Date(2026, 11, 22, 10, 0, 0))).toEqual(new Date(2026, 11, 22, 10, 1));
    expect(minScheduleValue(NOW)).toBe("2026-12-22T10:01");
    expect(minScheduleValue(new Date(2026, 11, 31, 23, 59, 30))).toBe("2027-01-01T00:00");
  });
});

describe("konversi tanggal", () => {
  it("parseLocalDateTime membaca nilai datetime-local sebagai waktu lokal", () => {
    expect(parseLocalDateTime("2026-12-23T10:00")).toEqual(new Date(2026, 11, 23, 10, 0));
    expect(parseLocalDateTime("2026-12-23T10:00:45")).toEqual(new Date(2026, 11, 23, 10, 0, 45));
    for (const value of ["", "2026-12-23", "2026-13-01T10:00", "2026-12-23T24:00", "2026-12-23 10:00"]) {
      expect(parseLocalDateTime(value)).toBeNull();
    }
  });

  it("toScheduledAtIso menghasilkan ISO UTC berakhiran Z untuk waktu lokal yang sama", () => {
    const iso = toScheduledAtIso("2026-12-23T10:00");
    expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(iso).toBe(new Date(2026, 11, 23, 10, 0).toISOString());
    expect(() => toScheduledAtIso("bukan-tanggal")).toThrow();
  });
});

describe("toCreateOrderInput", () => {
  const service = { id: "svc-1", providerId: "prov-1" };

  it("membentuk body tanpa harga dan tanpa catatan kosong", () => {
    expect(toCreateOrderInput({ scheduledAt: "2026-12-23T10:00", address: "Jl. Merdeka 1", notes: "" }, service)).toEqual({
      providerId: "prov-1",
      serviceId: "svc-1",
      scheduledAt: new Date(2026, 11, 23, 10, 0).toISOString(),
      address: "Jl. Merdeka 1",
    });
  });

  it("menyertakan catatan bila diisi", () => {
    const input = toCreateOrderInput({ scheduledAt: "2026-12-23T10:00", address: "Jl. Merdeka 1", notes: "Lantai 2" }, service);
    expect(input.notes).toBe("Lantai 2");
  });
});
