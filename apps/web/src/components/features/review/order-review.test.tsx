import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it } from "vitest";

import { API, fail, mockSession, ok, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import { OrderDetail } from "@/components/features/order/order-detail";
import type { OrderRole } from "@/lib/api/order";
import { server } from "@/mocks/server";

const ID = "77777777-0000-4000-8000-000000000001";

const review = (overrides: object = {}) => ({
  reviewId: "r-1",
  orderId: ID,
  providerId: "p-1",
  customerId: "u-1",
  rating: 4,
  comment: "Rapi\n<b>dan cepat</b>",
  createdAt: "2026-12-24T03:00:00.000Z",
  ...overrides,
});

/** Merender detail pesanan dan mengembalikan id tiap request ulasan. */
function setup(status: string, respond: () => Response, as: OrderRole = "customer") {
  const ids: unknown[] = [];
  mockSession({ provider: true });
  server.use(
    http.get(`${API}/order/orders/:id`, () =>
      ok({
        orderId: ID,
        customerId: "u-1",
        providerId: "p-1",
        serviceId: "s-1",
        serviceTitle: "Servis AC",
        totalPrice: 50000,
        currency: "IDR",
        status,
        scheduledAt: "2026-12-23T03:00:00.000Z",
        address: "Jl. Merdeka No. 1, Bandung",
        notes: null,
        createdAt: "2026-12-22T03:00:00.000Z",
      }),
    ),
    http.get(`${API}/review/reviews/order/:id`, ({ params }) => {
      ids.push(params.id);
      return respond();
    }),
  );
  renderWithClient(<OrderDetail as={as} id={ID} />);
  return ids;
}

const orderShown = () => screen.findByRole("heading", { level: 2, name: "Servis AC" });
const section = () => screen.findByRole("region", { name: "Ulasan" });

describe("ulasan di detail pesanan", () => {
  // COMPLETED: ulasan sudah tersimpan, tetapi BE belum sempat mengubah status pesanan.
  it.each(["COMPLETED", "REVIEWED"])("%s: menampilkan bintang, tanggal, dan komentar sebagai teks", async (status) => {
    const ids = setup(status, () => ok(review()));
    expect(await screen.findByText("Memuat ulasan…")).toBeInTheDocument();
    expect(await screen.findByText("4 dari 5 bintang")).toBeInTheDocument();

    const region = within(await section());
    expect(region.getByText("★4")).toHaveAttribute("aria-hidden", "true");
    expect(region.getByText("24 Desember 2026")).toHaveAttribute("datetime", "2026-12-24T03:00:00.000Z");
    const comment = region.getByText(/dan cepat/);
    expect(comment.textContent).toBe("Rapi\n<b>dan cepat</b>");
    expect(comment).toHaveClass("whitespace-pre-line", "wrap-anywhere");
    expect(ids).toEqual([ID]);
  });

  it.each([1, 2, 3, 4, 5])("rating %i tampil di gelembung dan untuk screen reader", async (rating) => {
    setup("REVIEWED", () => ok(review({ rating })));
    expect(await screen.findByText(`${rating} dari 5 bintang`)).toBeInTheDocument();
    expect((await section()).querySelector("p")?.textContent).toBe(`★${rating}${rating} dari 5 bintang`);
  });

  it("tanpa komentar: hanya bintang dan tanggal", async () => {
    setup("REVIEWED", () => ok(review({ comment: null })));
    expect(await screen.findByText("4 dari 5 bintang")).toBeInTheDocument();
    expect((await section()).querySelectorAll("p")).toHaveLength(1);
  });

  it("belum ada ulasan (404): bagian ini tidak tampil", async () => {
    const ids = setup("REVIEWED", () => fail(404, "NOT_FOUND", "Pesan BE"));
    await orderShown();
    await waitFor(() => expect(screen.queryByRole("region", { name: "Ulasan" })).not.toBeInTheDocument());
    expect(ids).toHaveLength(1);
    expect(screen.queryByText("Pesan BE")).not.toBeInTheDocument();
  });

  it("gagal dimuat: rincian pesanan tetap tampil dan ulasan bisa dicoba lagi", async () => {
    let failing = true;
    setup("REVIEWED", () => (failing ? fail(503, "UPSTREAM_UNAVAILABLE", "Service sedang tidak tersedia") : ok(review())));
    expect(await screen.findByText("Gagal memuat ulasan", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(await orderShown()).toBeInTheDocument();

    failing = false;
    fireEvent.click(within(await section()).getByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("4 dari 5 bintang")).toBeInTheDocument();
  });

  it.each([
    ["customer", "PENDING_PAYMENT"],
    ["customer", "IN_PROGRESS"],
    ["customer", "CANCELLED"],
    ["customer", "DISPUTED"],
    ["provider", "COMPLETED"],
    ["provider", "REVIEWED"],
  ] as const)("%s, %s: tidak ada bagian ulasan maupun request", async (as, status) => {
    const ids = setup(status, () => ok(review()), as);
    await orderShown();
    expect(screen.queryByRole("region", { name: "Ulasan" })).not.toBeInTheDocument();
    expect(ids).toEqual([]);
  });
});
