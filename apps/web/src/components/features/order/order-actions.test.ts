import { describe, expect, it } from "vitest";

import { ORDER_STATUSES, type OrderAction, type OrderRole, type OrderStatus } from "@/lib/api/order";

import { getOrderActions } from "./order-actions";

const cases: [OrderStatus, OrderRole, OrderAction[]][] = [
  ["PENDING_PAYMENT", "customer", ["CANCEL"]],
  ["PENDING_PAYMENT", "provider", []],
  ["PAID", "customer", ["CANCEL"]],
  ["PAID", "provider", ["ACCEPT", "REJECT"]],
  ["ACCEPTED", "customer", ["CANCEL"]],
  ["ACCEPTED", "provider", ["START", "CANCEL"]],
  ["IN_PROGRESS", "customer", ["CANCEL"]],
  ["IN_PROGRESS", "provider", ["COMPLETE", "CANCEL"]],
  ["COMPLETED", "customer", []],
  ["COMPLETED", "provider", []],
  ["REVIEWED", "customer", []],
  ["REVIEWED", "provider", []],
  ["REJECTED", "customer", []],
  ["REJECTED", "provider", []],
  ["CANCELLED", "customer", []],
  ["CANCELLED", "provider", []],
  ["EXPIRED", "customer", []],
  ["EXPIRED", "provider", []],
];

describe("getOrderActions", () => {
  it.each(cases)("%s sebagai %s -> %j", (status, role, expected) => {
    expect(getOrderActions(status, role)).toEqual(expected);
  });

  it("tabel di atas mencakup setiap pasangan status x peran", () => {
    const covered = new Set(cases.map(([status, role]) => `${status}:${role}`));
    const all = ORDER_STATUSES.flatMap((status) => [`${status}:customer`, `${status}:provider`]);
    expect([...covered].sort()).toEqual(all.sort());
  });

  it.each(["DISPUTED", "constructor", ""])("status tak dikenal %j tidak punya aksi", (status) => {
    expect(getOrderActions(status, "customer")).toEqual([]);
    expect(getOrderActions(status, "provider")).toEqual([]);
  });
});
