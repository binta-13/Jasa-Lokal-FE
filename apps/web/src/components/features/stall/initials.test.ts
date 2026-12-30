import { describe, expect, it } from "vitest";

import { initials } from "./initials";

describe("initials", () => {
  it.each([
    ["Budi Teknik", "BT"],
    ["Pak Joko Bangunan", "PJ"],
    ["kinclong", "K"],
    ["  Budi   &  Sons ", "BS"],
    ["(Jaya) #1", "J1"],
    ["🔧 Élan Servis", "ÉS"],
    ["O'Neil", "O"],
    ["*** !!!", ""],
  ])("%s -> %s", (name, expected) => {
    expect(initials(name)).toBe(expected);
  });
});
