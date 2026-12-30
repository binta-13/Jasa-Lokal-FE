import { screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import { ORDER_STATUSES, orderStatusLabel, type OrderRole } from "@/lib/api/order";

import { OrderCard } from "./order-card";

function renderCard(as: OrderRole, overrides: object = {}) {
  const order = {
    orderId: "o-1",
    providerId: "p-1",
    serviceId: "s-1",
    serviceTitle: "Cuci AC",
    totalPrice: 75000,
    currency: "IDR",
    status: "PAID",
    scheduledAt: "2026-12-23T03:00:00.000Z",
    address: "Jl. Melati No. 12",
    createdAt: "2026-12-22T03:00:00.000Z",
    ...overrides,
  };
  const { unmount } = renderWithClient(<OrderCard order={order} as={as} />);
  return { card: within(screen.getByRole("heading", { name: "Cuci AC" }).closest("li") as HTMLElement), unmount };
}

// Map agar "constructor" tidak cocok dengan prototype.
const COLORS = new Map(
  Object.entries({
    PENDING_PAYMENT: "bg-border",
    PAID: "bg-sun",
    ACCEPTED: "bg-sky",
    IN_PROGRESS: "bg-navy",
    COMPLETED: "bg-success",
    REVIEWED: "bg-success",
    REJECTED: "bg-destructive",
    CANCELLED: "bg-border",
    EXPIRED: "bg-border",
  }),
);

describe("OrderCard", () => {
  it.each(["customer", "provider"] as const)("%s: label dan warna badge tiap status", (as) => {
    for (const status of [...ORDER_STATUSES, "DISPUTED", "constructor"]) {
      const { card, unmount } = renderCard(as, { status });
      const color = as === "customer" && status === "PENDING_PAYMENT" ? "bg-warning" : (COLORS.get(status) ?? "bg-border");
      expect(card.getByText(orderStatusLabel(status)), status).toHaveClass(color);
      unmount();
    }
  });

  it("kotak tanggal tersembunyi dari screen reader, dengan tanggal lengkap sebagai teks", () => {
    const { card } = renderCard("provider");
    expect(card.getByText("Des").closest("[aria-hidden=true]")).toHaveTextContent("Rabu23Des");
    expect(card.getByText("Jadwal").nextElementSibling).toHaveTextContent(/^Rabu, 23 Desember 2026 pukul/);
  });

  it("tanggal tidak valid: tanpa kotak tanggal, teksnya apa adanya", () => {
    const { card } = renderCard("provider", { scheduledAt: "bukan-tanggal" });
    expect(card.getByText("Jadwal").nextElementSibling).toHaveTextContent("bukan-tanggal");
    expect(card.queryByText(/NaN|Invalid/)).not.toBeInTheDocument();
    expect(card.getByRole("heading").closest("li")?.querySelector("div[aria-hidden=true]")).toBeNull();
  });
});
