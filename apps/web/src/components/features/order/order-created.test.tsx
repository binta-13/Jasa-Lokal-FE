import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { CreatedOrder } from "@/lib/api/order";
import { formatDateTime } from "@/lib/utils/format";

import { OrderCreated } from "./order-created";

const order: CreatedOrder = {
  orderId: "77777777-0000-4000-8000-000000000001",
  providerId: "p-1",
  serviceId: "s-1",
  serviceTitle: "Bersih Kamar Mandi",
  totalPrice: 50000,
  currency: "IDR",
  status: "PENDING_PAYMENT",
  scheduledAt: new Date(2027, 0, 4, 9, 5).toISOString(),
  address: "Jl. Merdeka No. 1, Bandung",
  notes: "Lantai 2\nBel rusak, ketuk saja",
  createdAt: "2026-12-22T03:00:00.000Z",
};

const rows = () =>
  screen.getAllByRole("term").map((term) => [term.textContent, term.nextElementSibling?.textContent]);

describe("OrderCreated", () => {
  it("menampilkan semua data pesanan, dengan kotak tanggal sesuai jadwal", () => {
    const { container } = render(<OrderCreated order={order} />);
    expect(rows()).toEqual([
      ["Layanan", "Bersih Kamar Mandi"],
      ["Jadwal", formatDateTime(order.scheduledAt)],
      ["Nomor pesanan", order.orderId],
      ["Alamat", "Jl. Merdeka No. 1, Bandung"],
      ["Catatan", "Lantai 2\nBel rusak, ketuk saja"],
      ["Total", "Rp 50.000"],
      ["Status", "Menunggu pembayaran"],
    ]);
    expect(container).toHaveTextContent("Senin4Jan");
    expect(screen.getByRole("heading", { level: 2, name: "Pesanan berhasil dibuat" })).toHaveFocus();
    expect(screen.getAllByRole("link")).toHaveLength(3);
  });

  it.each([null, undefined, ""])("catatan %j: barisnya tidak tampil", (notes) => {
    render(<OrderCreated order={{ ...order, notes }} />);
    expect(rows().map(([label]) => label)).not.toContain("Catatan");
  });

  it("nilai panjang dan beberapa baris dipenggal, bukan dipotong", () => {
    render(<OrderCreated order={order} />);
    for (const value of [order.orderId, order.address, /Bel rusak/]) {
      expect(screen.getByText(value)).toHaveClass("wrap-anywhere", "whitespace-pre-line");
    }
  });
});
