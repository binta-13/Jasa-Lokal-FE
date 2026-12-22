import { describe, expect, it } from "vitest";

import { getPostLoginPath } from "./auth";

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
