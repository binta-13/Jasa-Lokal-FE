import { describe, expect, it } from "vitest";

import { parsePageParam } from "./page-param";

describe("parsePageParam", () => {
  it.each([["1", 1], ["25", 25], ["10000", 10_000], [["3", "7"], 3]])("%j menjadi %i", (value, expected) => {
    expect(parsePageParam(value)).toBe(expected);
  });

  it.each([undefined, "", "abc", "0", "-1", "1.5", "2x", "10001", "999999"])("%j tidak valid, menjadi 1", (value) => {
    expect(parsePageParam(value)).toBe(1);
  });
});
