import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";

import { API, fail, mockSession, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import { ToastProvider } from "@/components/ui/toast";
import { server } from "@/mocks/server";

import { OrderList } from "./order-list";

// Zona eksplisit agar hasil tidak bergantung pada zona mesin yang menjalankan tes.
vi.mock("@/lib/utils/format", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/utils/format")>();
  return { ...actual, formatDateTime: (iso: string, zone = "Asia/Jakarta") => actual.formatDateTime(iso, zone) };
});

const order = (n: number, overrides: object = {}) => ({
  orderId: `o-${n}`,
  providerId: "p-1",
  serviceId: "s-1",
  serviceTitle: `Layanan ${n}`,
  totalPrice: 50000,
  currency: "IDR",
  status: "PENDING_PAYMENT",
  scheduledAt: "2026-12-23T03:00:00.000Z",
  address: "Jl. Merdeka No. 1, Bandung",
  notes: null,
  createdAt: "2026-12-22T03:00:00.000Z",
  ...overrides,
});

/** Mengembalikan query tiap request daftar pesanan. */
function mockOrders(items: object[], total = items.length) {
  const queries: Record<string, string>[] = [];
  server.use(
    http.get(`${API}/order/orders`, ({ request }) => {
      const query = Object.fromEntries(new URL(request.url).searchParams);
      queries.push(query);
      return HttpResponse.json({ data: items, error: null, meta: { total, page: Number(query.page), pageSize: 20 } });
    }),
  );
  return queries;
}

/** Region status daftar (sr-only); skeleton dan toast juga ber-role status, tetapi berupa div. */
const listStatus = () => screen.getAllByRole("status").find((element) => element.tagName === "P");
const visible = { selector: ":not([role=status])" };

describe("OrderList", () => {
  it("menampilkan skeleton lalu kartu pesanan", async () => {
    mockOrders([order(1, { notes: "Lantai 2\n<b>Bel rusak</b>" }), order(2, { status: "DISPUTED" })]);
    renderWithClient(<OrderList as="customer" page={1} />);

    expect(screen.getByRole("heading", { level: 1, name: "Pesanan Saya" })).toBeInTheDocument();
    expect(screen.getByText("Memuat…")).toBeInTheDocument();
    expect(listStatus()).toHaveTextContent("Memuat pesanan…");

    const card = async (name: string) =>
      within((await screen.findByRole("heading", { level: 2, name })).closest("li") as HTMLElement);
    const first = await card("Layanan 1");
    expect(first.getByText("Menunggu pembayaran")).toBeInTheDocument();
    expect(first.getByText("Rabu, 23 Desember 2026 pukul 10.00 WIB")).toBeInTheDocument();
    expect(first.getByText("Jl. Merdeka No. 1, Bandung")).toBeInTheDocument();
    expect(first.getByText("Rp 50.000")).toBeInTheDocument();
    const notes = first.getByText("Catatan").nextElementSibling;
    // Teks biasa: baris baru dipertahankan, markup tidak dirender.
    expect(notes?.textContent).toBe("Lantai 2\n<b>Bel rusak</b>");
    expect(notes).toHaveClass("whitespace-pre-line", "break-words");

    const second = await card("Layanan 2");
    expect(second.queryByText("Catatan")).not.toBeInTheDocument();
    expect(second.getByText("DISPUTED")).toBeInTheDocument();

    expect(listStatus()).toHaveTextContent(/^2 pesanan$/);
    expect(second.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
  });

  it.each([
    ["customer", "Pesanan Saya", "/dashboard/pesanan"],
    ["provider", "Pesanan Masuk", "/dashboard/pesanan-masuk"],
  ] as const)("%s: mengirim as yang benar dan menautkan halaman lain", async (as, title, path) => {
    const queries = mockOrders([order(1)], 45);
    renderWithClient(<OrderList as={as} page={2} />);

    const nav = within(await screen.findByRole("navigation", { name: "Halaman pesanan" }));
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(queries).toEqual([{ as, page: "2", pageSize: "20" }]);
    expect(nav.getByRole("link", { name: "Sebelumnya" })).toHaveAttribute("href", path);
    expect(nav.getByRole("link", { name: "Berikutnya" })).toHaveAttribute("href", `${path}?page=3`);
    expect(listStatus()).toHaveTextContent("45 pesanan, halaman 2 dari 3");
  });

  it.each([
    ["customer", "/dashboard/pesanan/o-1"],
    ["provider", "/dashboard/pesanan-masuk/o-1"],
  ] as const)("%s: kartu menautkan ke detail dengan nama yang memuat judul layanan", async (as, href) => {
    mockOrders([order(1)]);
    renderWithClient(<OrderList as={as} page={1} />);
    const link = await screen.findByRole("link", {
      name: "Lihat detail pesanan Layanan 1, Rabu, 23 Desember 2026 pukul 10.00 WIB",
    });
    expect(link).toHaveTextContent("Lihat detail");
    expect(link).toHaveAttribute("href", href);
  });

  it("Beri ulasan hanya untuk customer pada pesanan COMPLETED", async () => {
    mockOrders([order(1, { status: "COMPLETED" }), order(2, { status: "REVIEWED" }), order(3, { status: "PAID" })]);
    const { unmount } = renderWithClient(<OrderList as="customer" page={1} />);
    const link = await screen.findByRole("link", { name: /^Beri ulasan/ });
    expect(link).toHaveAccessibleName("Beri ulasan untuk pesanan Layanan 1, Rabu, 23 Desember 2026 pukul 10.00 WIB");
    expect(link).toHaveAttribute("href", "/dashboard/pesanan/o-1#ulasan");

    unmount();
    renderWithClient(<OrderList as="provider" page={1} />);
    await screen.findByRole("heading", { name: "Layanan 1" });
    expect(screen.queryByRole("link", { name: /^Beri ulasan/ })).not.toBeInTheDocument();
  });

  it("menonaktifkan Berikutnya di halaman terakhir", async () => {
    mockOrders([order(1)], 21);
    renderWithClient(<OrderList as="customer" page={2} />);
    expect(await screen.findByText("Halaman 2 dari 2")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Berikutnya" })).not.toBeInTheDocument();
  });

  it("customer tanpa pesanan diarahkan ke pencarian", async () => {
    mockOrders([]);
    renderWithClient(<OrderList as="customer" page={1} />);
    expect(await screen.findByText("Belum ada pesanan", visible)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cari jasa" })).toHaveAttribute("href", "/cari");
  });

  it("provider tanpa pesanan melihat daftar kosong", async () => {
    mockSession({ provider: true });
    mockOrders([]);
    renderWithClient(<OrderList as="provider" page={1} />);
    expect(await screen.findByText("Belum ada pesanan masuk")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Jadi provider" })).not.toBeInTheDocument();
  });

  it("user tanpa profil provider diajak mendaftar", async () => {
    mockSession({ provider: false });
    mockOrders([]);
    renderWithClient(<OrderList as="provider" page={1} />);
    expect(await screen.findByText("Anda belum terdaftar sebagai provider")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Jadi provider" })).toHaveAttribute("href", "/dashboard/profil");
  });

  it("membedakan halaman di luar rentang dari daftar kosong", async () => {
    mockOrders([], 21);
    renderWithClient(<OrderList as="customer" page={9} />);
    expect(await screen.findByText("Halaman tidak ditemukan", visible)).toBeInTheDocument();
    expect(screen.getByText("Daftar pesanan ini hanya 2 halaman.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ke halaman pertama" })).toHaveAttribute("href", "/dashboard/pesanan");
  });

  it("menampilkan error setelah satu percobaan ulang, lalu memuat lewat Coba lagi", async () => {
    let calls = 0;
    server.use(
      http.get(`${API}/order/orders`, () => {
        calls += 1;
        return fail(503, "UPSTREAM_UNAVAILABLE", "Service sedang tidak tersedia");
      }),
    );
    renderWithClient(<OrderList as="customer" page={1} />);
    expect(await screen.findByText("Service sedang tidak tersedia", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(calls).toBe(2);

    mockOrders([order(1)]);
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByRole("heading", { name: "Layanan 1" })).toBeInTheDocument();
  });

  it("muat ulang di latar gagal: daftar tetap tampil dengan catatan yang hilang setelah berhasil", async () => {
    mockOrders([order(1)]);
    const { queryClient } = renderWithClient(<OrderList as="customer" page={1} />);
    await screen.findByRole("heading", { name: "Layanan 1" });

    const failing = () => fail(503, "UPSTREAM_UNAVAILABLE", "Service sedang tidak tersedia");
    server.use(http.get(`${API}/order/orders`, failing));
    void queryClient.invalidateQueries();
    expect(await screen.findByText("Gagal memuat data terbaru.", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(listStatus()).toHaveTextContent("Gagal memuat data terbaru. 1 pesanan");
    expect(screen.getByRole("heading", { name: "Layanan 1" })).toBeInTheDocument();
    expect(screen.queryByText("Service sedang tidak tersedia")).not.toBeInTheDocument();

    // Gagal lagi: teks status sempat berganti, jadi kegagalannya diumumkan ulang.
    const retry = screen.getByRole("button", { name: "Coba lagi" });
    retry.focus();
    fireEvent.click(retry);
    await waitFor(() => expect(listStatus()).toHaveTextContent(/^Memuat ulang pesanan…$/));
    await waitFor(() => expect(listStatus()).toHaveTextContent("Gagal memuat data terbaru."), { timeout: 3000 });
    expect(retry).toHaveFocus();

    mockOrders([order(1, { status: "PAID" })]);
    fireEvent.click(retry);
    expect(await screen.findByText("Sudah dibayar")).toBeInTheDocument();
    expect(screen.queryByText("Gagal memuat data terbaru.")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Coba lagi" })).not.toBeInTheDocument();
    expect(listStatus()).toHaveTextContent(/^1 pesanan$/);
    await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveFocus());
  });

  it("memindahkan fokus ke judul hanya saat halaman berganti, termasuk di Strict Mode", async () => {
    mockOrders([order(1)], 21);
    const { queryClient, rerender } = renderWithClient(
      <StrictMode>
        <OrderList as="customer" page={1} />
      </StrictMode>,
    );
    await screen.findByText("Halaman 1 dari 2");
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).not.toHaveFocus();

    rerender(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <StrictMode>
            <OrderList as="customer" page={2} />
          </StrictMode>
        </ToastProvider>
      </QueryClientProvider>,
    );
    expect(heading).toHaveFocus();
    expect(listStatus()).toHaveTextContent("Memuat pesanan…");
    await waitFor(() => expect(listStatus()).toHaveTextContent("21 pesanan, halaman 2 dari 2"));
    expect(heading).toHaveFocus();
  });
});
