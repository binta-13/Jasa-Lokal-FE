import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Providers } from "@/app/providers";

import { removeLegacyRefreshToken } from "./legacy-token-cleanup";

const KEY = "jasakita.refreshToken";

describe("removeLegacyRefreshToken", () => {
  afterEach(() => vi.restoreAllMocks());

  it("aplikasi menghapus token lama saat dibuka tanpa menyentuh key lain", () => {
    window.localStorage.setItem(KEY, "token-lama");
    window.localStorage.setItem("lain", "tetap");
    render(<Providers>Halaman publik</Providers>);
    expect(window.localStorage.getItem(KEY)).toBeNull();
    expect(window.localStorage.getItem("lain")).toBe("tetap");
  });

  it("tidak melempar error bila storage tidak bisa diakses", () => {
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(() => removeLegacyRefreshToken()).not.toThrow();
  });
});
