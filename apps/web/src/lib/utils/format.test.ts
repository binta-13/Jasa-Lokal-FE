import { describe, expect, it } from "vitest";

import { formatDateTime } from "./format";

describe("formatDateTime", () => {
  it("menampilkan hari, tanggal, jam, dan zona waktu", () => {
    expect(formatDateTime("2026-12-23T03:00:00.000Z", "Asia/Jakarta")).toBe("Rabu, 23 Desember 2026 pukul 10.00 WIB");
    expect(formatDateTime("2026-12-23T03:00:00.000Z", "Asia/Makassar")).toBe("Rabu, 23 Desember 2026 pukul 11.00 WITA");
  });

  it("mengembalikan input apa adanya bila bukan tanggal valid", () => {
    expect(formatDateTime("bukan-tanggal")).toBe("bukan-tanggal");
  });
});
