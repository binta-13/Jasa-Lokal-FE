import { describe, expect, it } from "vitest";

import { formatDate, formatDateParts, formatDateTime } from "./format";

describe("formatDate", () => {
  it("menampilkan tanggal dalam WIB, dan input apa adanya bila tidak valid", () => {
    expect(formatDate("2026-12-23T18:00:00.000Z")).toBe("24 Desember 2026");
    expect(formatDate("bukan-tanggal")).toBe("bukan-tanggal");
  });
});

describe("formatDateParts", () => {
  it("mengikuti zona waktu, sehingga hari dan bulannya sama dengan formatDateTime", () => {
    const iso = "2026-12-31T16:30:00.000Z";
    expect(formatDateParts(iso, "Asia/Jakarta")).toEqual({ weekday: "Kamis", day: "31", month: "Des" });
    expect(formatDateParts(iso, "Asia/Makassar")).toEqual({ weekday: "Jumat", day: "1", month: "Jan" });
  });

  it("menghasilkan null bila bukan tanggal valid", () => {
    expect(formatDateParts("bukan-tanggal")).toBeNull();
  });
});

describe("formatDateTime", () => {
  it("menampilkan hari, tanggal, jam, dan zona waktu", () => {
    expect(formatDateTime("2026-12-23T03:00:00.000Z", "Asia/Jakarta")).toBe("Rabu, 23 Desember 2026 pukul 10.00 WIB");
    expect(formatDateTime("2026-12-23T03:00:00.000Z", "Asia/Makassar")).toBe("Rabu, 23 Desember 2026 pukul 11.00 WITA");
  });

  it("mengembalikan input apa adanya bila bukan tanggal valid", () => {
    expect(formatDateTime("bukan-tanggal")).toBe("bukan-tanggal");
  });
});
