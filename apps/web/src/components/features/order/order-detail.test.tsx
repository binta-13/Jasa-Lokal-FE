import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it, vi } from "vitest";

import DetailPesananMasukPage from "@/app/(dashboard)/dashboard/pesanan-masuk/[id]/page";
import DetailPesananPage from "@/app/(dashboard)/dashboard/pesanan/[id]/page";
import { API, fail, mockSession, ok, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import type { OrderRole } from "@/lib/api/order";
import { server } from "@/mocks/server";

// Zona eksplisit agar hasil tidak bergantung pada zona mesin yang menjalankan tes.
vi.mock("@/lib/utils/format", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/utils/format")>();
  return { ...actual, formatDateTime: (iso: string, zone = "Asia/Jakarta") => actual.formatDateTime(iso, zone) };
});

const ID = "77777777-0000-4000-8000-000000000001";
const PAGES = { customer: DetailPesananPage, provider: DetailPesananMasukPage };

// Milik user u-1 (customer) dan provider p-1, sama dengan mockSession.
const order = (overrides: object = {}) => ({
  orderId: ID,
  customerId: "u-1",
  providerId: "p-1",
  serviceId: "s-1",
  serviceTitle: "Servis AC",
  totalPrice: 50000,
  currency: "IDR",
  status: "PAID",
  scheduledAt: "2026-12-23T03:00:00.000Z",
  address: "Jl. Merdeka No. 1, Bandung",
  notes: null,
  createdAt: "2026-12-22T03:00:00.000Z",
  updatedAt: "2026-12-22T09:00:00.000Z",
  ...overrides,
});

/** Mengembalikan id tiap request detail pesanan. */
function mockOrder(respond: () => Response) {
  const ids: unknown[] = [];
  server.use(
    http.get(`${API}/order/orders/:id`, ({ params }) => {
      ids.push(params.id);
      return respond();
    }),
  );
  return ids;
}

const renderPage = async (as: OrderRole, id = ID) =>
  renderWithClient(await PAGES[as]({ params: Promise.resolve({ id }) }));
const valueOf = (label: string) => screen.getByText(label).nextElementSibling;
const unavailable = () => fail(503, "UPSTREAM_UNAVAILABLE", "Service sedang tidak tersedia");

async function expectNotFound() {
  expect(await screen.findByRole("heading", { level: 2, name: "Pesanan tidak ditemukan" })).toBeInTheDocument();
  expect(screen.queryByText("Servis AC")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Coba lagi" })).not.toBeInTheDocument();
}

describe("halaman detail pesanan", () => {
  it.each([
    // Pihak lawan sengaja bukan user ini, agar tiap route terbukti memeriksa pemilik yang benar.
    ["customer", { providerId: "p-lain" }, "Kembali ke Pesanan Saya", "/dashboard/pesanan"],
    ["provider", { customerId: "u-lain" }, "Kembali ke Pesanan Masuk", "/dashboard/pesanan-masuk"],
  ] as const)("%s: menampilkan rincian, timeline, dan tautan kembali", async (as, overrides, back, path) => {
    mockSession({ provider: true });
    const ids = mockOrder(() => ok(order({ notes: "Lantai 2\n<b>Bel rusak</b>", ...overrides })));
    await renderPage(as);

    expect(screen.getByRole("heading", { level: 1, name: "Detail Pesanan" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: back })).toHaveAttribute("href", path);
    expect(screen.getByText("Memuat…")).toBeInTheDocument();

    expect(await screen.findByRole("heading", { level: 2, name: "Servis AC" })).toBeInTheDocument();
    expect(ids).toEqual([ID]);
    expect(screen.getByText("Sudah dibayar")).toBeInTheDocument();
    expect(valueOf("Nomor pesanan")).toHaveTextContent(ID);
    expect(valueOf("Jadwal")).toHaveTextContent("Rabu, 23 Desember 2026 pukul 10.00 WIB");
    expect(valueOf("Alamat")).toHaveTextContent("Jl. Merdeka No. 1, Bandung");
    expect(valueOf("Catatan")?.textContent).toBe("Lantai 2\n<b>Bel rusak</b>");
    expect(valueOf("Total")).toHaveTextContent("Rp 50.000");
    expect(valueOf("Waktu dibuat")).toHaveTextContent("Selasa, 22 Desember 2026 pukul 10.00 WIB");

    const timeline = within(screen.getByRole("region", { name: "Status pesanan" }));
    expect(timeline.getByText("Dibayar").closest("li")).toHaveAttribute("aria-current", "step");
    // Satu badge saja, di kartu timeline.
    expect(timeline.getByText("Sudah dibayar")).toBeInTheDocument();
    // Aksi tetap di daftar.
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it.each([
    ["customer", "bg-warning"],
    ["provider", "bg-border"],
  ] as const)("%s: badge menunggu pembayaran memakai warna sesuai peran", async (as, className) => {
    mockSession({ provider: true });
    mockOrder(() => ok(order({ status: "PENDING_PAYMENT" })));
    await renderPage(as);
    expect(await screen.findByText("Menunggu pembayaran")).toHaveClass(className);
  });

  it("provider tidak melihat bagian ulasan", async () => {
    mockSession({ provider: true });
    const reviews = vi.fn(() => fail(403, "FORBIDDEN", "Pesan BE"));
    server.use(http.get(`${API}/review/reviews/order/:id`, reviews));
    mockOrder(() => ok(order({ status: "COMPLETED" })));
    await renderPage("provider");
    expect(await screen.findByRole("region", { name: "Servis AC" })).toBeInTheDocument();
    expect(screen.queryByText("Ulasan")).not.toBeInTheDocument();
    expect(reviews).not.toHaveBeenCalled();
  });

  it("tanpa catatan dan status tidak dikenal: badge tampil, catatan dan timeline tidak", async () => {
    mockSession({ provider: false });
    mockOrder(() => ok(order({ status: "DISPUTED" })));
    await renderPage("customer");
    const summary = await screen.findByRole("region", { name: "Servis AC" });
    expect(screen.getAllByText("DISPUTED")).toHaveLength(1);
    expect(within(summary).getByText("DISPUTED")).toBeInTheDocument();
    expect(screen.queryByText("Catatan")).not.toBeInTheDocument();
    expect(screen.queryByText("Status pesanan")).not.toBeInTheDocument();
  });

  describe.each(["customer", "provider"] as const)("route %s", (as) => {
    it.each([
      [403, "FORBIDDEN"],
      [404, "NOT_FOUND"],
    ])("%i: pesanan tidak ditemukan", async (status, code) => {
      mockSession({ provider: true });
      mockOrder(() => fail(status, code, "Pesan BE"));
      await renderPage(as);
      await expectNotFound();
      expect(screen.queryByText("Pesan BE")).not.toBeInTheDocument();
    });

    it("id tidak valid: pesanan tidak ditemukan tanpa memanggil BE", async () => {
      mockSession({ provider: true });
      const ids = mockOrder(() => ok(order()));
      await renderPage(as, "abc");
      await expectNotFound();
      expect(ids).toEqual([]);
    });
  });

  it.each([
    ["customer", "milik customer lain", { customerId: "u-lain" }, true],
    ["provider", "untuk provider lain", { providerId: "p-lain" }, true],
    ["provider", "dibuka user tanpa profil provider", {}, false],
  ] as const)("route %s, pesanan %s: tidak ditemukan", async (as, _case, overrides, provider) => {
    mockSession({ provider });
    mockOrder(() => ok(order(overrides)));
    await renderPage(as);
    await expectNotFound();
  });

  it("gagal dimuat setelah satu percobaan ulang, lalu tampil lewat Coba lagi", async () => {
    mockSession({ provider: false });
    const ids = mockOrder(unavailable);
    await renderPage("customer");
    expect(await screen.findByText("Service sedang tidak tersedia", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(ids).toHaveLength(2);

    mockOrder(() => ok(order()));
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByRole("heading", { name: "Servis AC" })).toBeInTheDocument();
  });

  it("profil provider gagal dimuat: error, bukan tidak ditemukan, dan bisa dicoba lagi", async () => {
    mockSession({ provider: true });
    server.use(http.get(`${API}/provider/me`, unavailable));
    mockOrder(() => ok(order()));
    await renderPage("provider");
    expect(await screen.findByText("Service sedang tidak tersedia")).toBeInTheDocument();
    expect(screen.queryByText("Pesanan tidak ditemukan")).not.toBeInTheDocument();
    expect(screen.queryByText("Servis AC")).not.toBeInTheDocument();

    mockSession({ provider: true });
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByRole("heading", { name: "Servis AC" })).toBeInTheDocument();
  });

  it("muat ulang gagal: data lama tetap tampil, tetapi hilang bila akses dicabut", async () => {
    mockSession({ provider: false });
    mockOrder(() => ok(order()));
    const { queryClient } = await renderPage("customer");
    await screen.findByRole("heading", { name: "Servis AC" });

    mockOrder(unavailable);
    await act(() => queryClient.invalidateQueries({ queryKey: ["order"] }));
    expect(await screen.findByText("Gagal memuat data terbaru")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Servis AC" })).toBeInTheDocument();

    mockOrder(() => ok(order({ status: "ACCEPTED" })));
    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByText("Diterima penyedia")).toBeInTheDocument();
    // Timeline mengikuti data terbaru tanpa memuat ulang halaman.
    expect(screen.getByText("Diterima").closest("li")).toHaveAttribute("aria-current", "step");
    expect(screen.getByText("Dibayar").closest("li")).not.toHaveAttribute("aria-current");
    await waitFor(() => expect(screen.queryByText("Gagal memuat data terbaru")).not.toBeInTheDocument());

    mockOrder(() => fail(403, "FORBIDDEN", "Pesan BE"));
    await act(() => queryClient.invalidateQueries({ queryKey: ["order"] }));
    await expectNotFound();
  });
});
