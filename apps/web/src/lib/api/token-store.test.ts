import { afterEach, describe, expect, it, vi } from "vitest";

import {
  clearSession,
  getAccessToken,
  getRefreshToken,
  getSessionVersion,
  REFRESH_TOKEN_STORAGE_KEY,
  setSession,
} from "./token-store";

const tokens = { accessToken: "access-1", refreshToken: "refresh-1-aaaaaaaaaaaaaaaa" };

describe("token-store", () => {
  afterEach(() => vi.restoreAllMocks());

  it("menyimpan access token di memori dan refresh token di localStorage", () => {
    setSession(tokens);
    expect(getAccessToken()).toBe("access-1");
    expect(getRefreshToken()).toBe(tokens.refreshToken);
    expect(window.localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)).toBe(tokens.refreshToken);
    // Access token tidak pernah ditulis ke storage.
    expect(JSON.stringify({ ...window.localStorage })).not.toContain("access-1");
    expect(JSON.stringify({ ...window.sessionStorage })).not.toContain("access-1");
  });

  it("clearSession menghapus kedua token", () => {
    setSession(tokens);
    clearSession();
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(window.localStorage.getItem(REFRESH_TOKEN_STORAGE_KEY)).toBeNull();
  });

  it("tetap bekerja di memori bila localStorage melempar error", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });

    setSession(tokens);
    expect(getRefreshToken()).toBe(tokens.refreshToken);
    expect(() => clearSession()).not.toThrow();
    expect(getRefreshToken()).toBeNull();
  });

  it("versi sesi berubah setiap set dan clear", () => {
    const start = getSessionVersion();
    setSession(tokens);
    expect(getSessionVersion()).toBe(start + 1);
    clearSession();
    expect(getSessionVersion()).toBe(start + 2);
  });
});
