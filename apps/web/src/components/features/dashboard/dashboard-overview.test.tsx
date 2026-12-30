import { fireEvent, screen, within } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it, vi } from "vitest";

import { server } from "@/mocks/server";

import { DashboardOverview } from "./dashboard-overview";
import { API, fail, me, mockSession, ok, providerProfile, renderWithClient } from "./dashboard-test-utils";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }), usePathname: () => "/dashboard" }));

describe("DashboardOverview: jumlah layanan aktif", () => {
  it("menampilkan Gagal memuat saat jumlah layanan gagal dimuat, lalu memuat ulang lewat Coba lagi", async () => {
    mockSession({ provider: true });
    let calls = 0;
    server.use(
      http.get(`${API}/catalog/services`, () => {
        calls += 1;
        return calls === 1
          ? fail(503, "UPSTREAM_UNAVAILABLE", "Service sedang tidak tersedia")
          : serviceListResponse(3);
      }),
    );
    renderWithClient(<DashboardOverview />);

    const card = await screen.findByRole("region", { name: "Provider" });
    expect(await within(card).findByText("Gagal memuat")).toBeInTheDocument();

    fireEvent.click(within(card).getByRole("button", { name: "Coba lagi memuat jumlah layanan" }));

    expect(await within(card).findByText("3")).toBeInTheDocument();
    expect(within(card).queryByText("Gagal memuat")).not.toBeInTheDocument();
    expect(calls).toBe(2);
  });
});

describe("DashboardOverview: keadaan profil provider", () => {
  /** Akun dan Pesanan harus ada di semua keadaan. */
  function expectAccountAndOrders() {
    const account = within(screen.getByRole("region", { name: "Akun" }));
    for (const text of [me.name, me.email, me.phone]) expect(account.getByText(text)).toBeInTheDocument();
    const orders = within(screen.getByRole("region", { name: "Pesanan" }));
    expect(orders.getByRole("link", { name: "Lihat pesanan" })).toHaveAttribute("href", "/dashboard/pesanan");
  }

  function mockProvider(overrides: object) {
    mockSession({ provider: true });
    server.use(
      http.get(`${API}/provider/me`, () => ok({ ...providerProfile, ...overrides })),
      http.get(`${API}/catalog/services`, () => serviceListResponse(2)),
      http.get(`${API}/order/orders`, () =>
        Response.json({ data: [], error: null, meta: { total: 0, page: 1, pageSize: 20 } }),
      ),
    );
  }

  it.each([
    ["PENDING", "Lapak Anda sedang ditinjau", "Profil Anda sedang ditinjau admin.", false],
    ["VERIFIED", "Belum ada pesanan masuk", "Pesanan baru muncul di sini setelah customer membayar.", true],
    ["REJECTED", "Pendaftaran provider ditolak", "Pendaftaran provider Anda ditolak admin.", false],
  ])("%s: judul, tautan, dan jam buka", async (verificationStatus, title, description, linksToOrders) => {
    mockProvider({ verificationStatus, ratingAvg: "4.9", ratingCount: 38 });
    renderWithClient(<DashboardOverview />);

    expect(await screen.findByRole("heading", { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByText(description)).toBeInTheDocument();
    expect(screen.queryAllByRole("link", { name: "Pesanan Masuk" })).toHaveLength(linksToOrders ? 1 : 0);
    expect(screen.getByRole("link", { name: "Kelola layanan" })).toHaveAttribute("href", "/dashboard/layanan");
    expect(screen.getByText("★ 4,9 dari 38 ulasan")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Jam buka" })).toHaveTextContent("08.00– sampai 17.00");
    expect(await within(screen.getByRole("region", { name: "Provider" })).findByText("2")).toBeInTheDocument();
    expectAccountAndOrders();
    expect(within(screen.getByRole("region", { name: "Provider" })).getByText("Budi Teknik")).toBeInTheDocument();
    expect(screen.queryByText(/sudah dijawab|\d+ pesanan/i)).not.toBeInTheDocument();
    expect(screen.queryAllByRole("region", { name: "Menunggu jawaban Anda" })).toHaveLength(linksToOrders ? 1 : 0);
    expect(screen.queryByRole("region", { name: "Jadwal Anda" })).not.toBeInTheDocument();
  });

  it("customer: sapaan dan ajakan, tanpa jam buka", async () => {
    mockSession({ provider: false });
    renderWithClient(<DashboardOverview />);
    expect(await screen.findByRole("link", { name: "Jadi provider" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Halo, Budi Santoso" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: /Jam buka|Provider/ })).not.toBeInTheDocument();
    expectAccountAndOrders();
  });

  it("memuat lalu gagal: h1, Akun, dan Pesanan tetap ada, dan Coba lagi memuat profil", async () => {
    mockProvider({});
    server.use(
      http.get(`${API}/provider/me`, () => fail(503, "UPSTREAM_UNAVAILABLE", "Service sedang tidak tersedia"), { once: true }),
    );
    renderWithClient(<DashboardOverview />);
    expect(screen.getByText("Memuat…")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();

    expect(await screen.findByText("Service sedang tidak tersedia")).toBeInTheDocument();
    expect(await screen.findByRole("heading", { level: 1, name: "Halo, Budi Santoso" })).toBeInTheDocument();
    expectAccountAndOrders();

    fireEvent.click(screen.getByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Lapak Anda sedang ditinjau" })).toBeInTheDocument();
  });
});

function serviceListResponse(count: number) {
  const items = Array.from({ length: count }, (_, index) => ({
    id: `s-${index}`,
    providerId: "p-1",
    categoryId: "c-1",
    title: `Layanan ${index}`,
    description: "Deskripsi layanan",
    priceType: "FIXED",
    price: "100000",
    isActive: true,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  }));
  return Response.json({ data: items, error: null, meta: { count } });
}
