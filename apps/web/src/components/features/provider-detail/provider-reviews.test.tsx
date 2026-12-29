import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { API, fail, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import { server } from "@/mocks/server";

import { ProviderReviews } from "./provider-reviews";

const review = (n: number, overrides: object = {}) => ({
  reviewId: `r-${n}`,
  orderId: `order-rahasia-${n}`,
  providerId: "p-1",
  customerId: `customer-rahasia-${n}`,
  rating: 4,
  comment: `Komentar ${n}`,
  createdAt: "2026-12-24T03:00:00.000Z",
  ...overrides,
});
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => review(from + i));
const unavailable = () => fail(503, "UPSTREAM_UNAVAILABLE", "Service sedang tidak tersedia");

/** `pages[n]` adalah isi halaman n + 1, atau fungsi untuk respons gagal. Mengembalikan query tiap request. */
function setup(pages: (object[] | (() => Response))[], total: number) {
  const queries: Record<string, string>[] = [];
  server.use(
    http.get(`${API}/review/reviews/provider/p-1`, ({ request }) => {
      const query = Object.fromEntries(new URL(request.url).searchParams);
      queries.push(query);
      const page = Number(query.page);
      const data = pages[page - 1] ?? [];
      if (typeof data === "function") return data();
      return HttpResponse.json({ data, error: null, meta: { total, page, pageSize: 10 } });
    }),
  );
  return { queries, ...renderWithClient(<ProviderReviews providerId="p-1" />) };
}

const items = async () => within(await screen.findByRole("list", { name: "Daftar ulasan" })).getAllByRole("listitem");
const more = () => screen.findByRole("button", { name: "Muat lainnya" });

describe("ProviderReviews", () => {
  it("menampilkan bintang, tanggal, dan komentar sebagai teks, tanpa id pengulas atau pesanan", async () => {
    const { queries, queryClient, container } = setup([[review(1, { comment: "<b>Rapi</b>" }), review(2, { comment: null })]], 2);
    expect(screen.getByText("Memuat…")).toBeInTheDocument();

    const [first, second] = await items();
    expect(within(first!).getByText("4 dari 5 bintang")).toBeInTheDocument();
    expect(within(first!).getByText("24 Desember 2026")).toBeInTheDocument();
    expect(within(first!).getByText("<b>Rapi</b>")).toBeInTheDocument();
    expect(second!.querySelectorAll("p")).toHaveLength(1);
    expect(screen.getByText("Menampilkan 2 dari 2 ulasan")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(queries).toEqual([{ page: "1", pageSize: "10" }]);

    const cache = JSON.stringify(queryClient.getQueryCache().getAll().map((query) => query.state.data));
    expect(cache).toContain("<b>Rapi</b>");
    expect(cache).not.toMatch(/rahasia|customerId|orderId/);
    expect(container.innerHTML).not.toContain("rahasia");
  });

  it("Muat lainnya: klik ganda memuat sekali, duplikat dibuang, dan fokus ke ulasan baru pertama", async () => {
    // Satu ulasan baru masuk setelah halaman 1 dimuat, jadi r-10 muncul lagi di halaman 2.
    const { queries } = setup([range(1, 10), range(10, 12)], 13);
    const button = await more();
    button.focus();
    fireEvent.click(button);
    fireEvent.click(button);

    await screen.findByText("Komentar 12");
    const shown = await items();
    expect(shown).toHaveLength(12);
    expect(screen.getAllByText("Komentar 10")).toHaveLength(1);
    await waitFor(() => expect(shown[10]).toHaveFocus());
    expect(queries.map((query) => query.page)).toEqual(["1", "2"]);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("halaman berikutnya gagal: daftar tetap ada dan bisa dicoba lagi", async () => {
    const pages: Parameters<typeof setup>[0] = [range(1, 10), unavailable];
    setup(pages, 11);
    const button = await more();
    button.focus();
    fireEvent.click(button);
    expect(await screen.findByText("Gagal memuat ulasan lainnya.", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(await items()).toHaveLength(10);
    expect(button).toHaveFocus();

    pages[1] = range(11, 11);
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("Komentar 11")).toBeInTheDocument();
    expect(screen.queryByText("Gagal memuat ulasan lainnya.")).not.toBeInTheDocument();
  });

  it("halaman pertama gagal, lalu tampil lewat Coba lagi", async () => {
    const pages: Parameters<typeof setup>[0] = [unavailable];
    setup(pages, 1);
    expect(await screen.findByText("Gagal memuat ulasan", {}, { timeout: 3000 })).toBeInTheDocument();
    pages[0] = range(1, 1);
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("Komentar 1")).toBeInTheDocument();
  });

  it("belum ada ulasan", async () => {
    setup([[]], 0);
    expect(await screen.findByText("Belum ada ulasan untuk ditampilkan")).toBeInTheDocument();
  });
});
