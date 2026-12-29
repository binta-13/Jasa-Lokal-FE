import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { testTokens } from "@/components/features/auth/auth-test-utils";
import { getDashboardNavGroups } from "@/components/layout/nav-config";
import { redirectToLogin } from "@/lib/api/auth-redirect";
import { getAccessToken, getRefreshToken, setSession } from "@/lib/api/token-store";
import { server } from "@/mocks/server";

import { DashboardOverview } from "./dashboard-overview";
import { API, fail, mockSession, renderWithClient } from "./dashboard-test-utils";
import { SessionGate } from "./session-gate";
import { UserMenu } from "./user-menu";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }), usePathname: () => "/dashboard" }));
vi.mock("@/lib/api/auth-redirect", () => ({ redirectToLogin: vi.fn() }));

afterEach(() => {
  replace.mockClear();
  vi.mocked(redirectToLogin).mockClear();
});

describe("SessionGate", () => {
  it("menampilkan konten setelah sesi valid", async () => {
    mockSession({ provider: false });
    renderWithClient(<SessionGate>Konten rahasia</SessionGate>);
    expect(screen.getByText("Memuat…").closest("[role=status]")).toHaveAttribute("aria-busy", "true");
    expect(await screen.findByText("Konten rahasia")).toBeInTheDocument();
  });

  it("mengarahkan ke login dan tidak merender konten bila sesi habis", async () => {
    setSession(testTokens);
    server.use(
      http.get(`${API}/auth/me`, () => fail(401, "UNAUTHENTICATED", "Token tidak valid")),
      http.post(`${API}/auth/refresh`, () => fail(401, "INVALID_REFRESH_TOKEN", "Refresh token tidak valid")),
    );
    renderWithClient(<SessionGate>Konten rahasia</SessionGate>);
    expect(await screen.findByText(/Sesi berakhir/)).toBeInTheDocument();
    expect(redirectToLogin).toHaveBeenCalled();
    expect(getRefreshToken()).toBeNull();
    expect(screen.queryByText("Konten rahasia")).not.toBeInTheDocument();
  });

  it("menampilkan error dan tombol coba lagi bila server gagal", async () => {
    server.use(http.get(`${API}/auth/me`, () => fail(503, "UPSTREAM_UNAVAILABLE", "Service sedang tidak tersedia")));
    renderWithClient(<SessionGate>Konten rahasia</SessionGate>);
    expect(await screen.findByText("Service sedang tidak tersedia")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Coba lagi" })).toBeInTheDocument();
  });
});

describe("UserMenu", () => {
  it("menampilkan user dan logout ke /login", async () => {
    setSession(testTokens);
    mockSession({ provider: false });
    const logoutRequests: { authorization: string | null; body: unknown }[] = [];
    server.use(
      http.post(`${API}/auth/logout`, async ({ request }) => {
        logoutRequests.push({ authorization: request.headers.get("authorization"), body: await request.json() });
        return new Response(null, { status: 204 });
      }),
    );
    const { queryClient } = renderWithClient(<UserMenu />);
    const clearCache = vi.spyOn(queryClient, "clear");

    expect(await screen.findByText("Budi Santoso")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Keluar" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
    expect(logoutRequests).toEqual([
      { authorization: `Bearer ${testTokens.accessToken}`, body: { refreshToken: testTokens.refreshToken } },
    ]);
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
    expect(clearCache).toHaveBeenCalled();
  });

  it("tetap keluar ke /login tanpa pesan error bila logout di BE gagal", async () => {
    setSession(testTokens);
    mockSession({ provider: false });
    server.use(http.post(`${API}/auth/logout`, () => fail(500, "INTERNAL_ERROR", "Server error")));
    const { queryClient } = renderWithClient(<UserMenu />);
    const clearCache = vi.spyOn(queryClient, "clear");

    expect(await screen.findByText("Budi Santoso")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Keluar" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
    expect(screen.queryByText("Gagal keluar")).not.toBeInTheDocument();
    expect(getRefreshToken()).toBeNull();
    expect(clearCache).toHaveBeenCalled();
  });
});

describe("DashboardOverview", () => {
  it("mengajak daftar provider bila belum punya profil", async () => {
    mockSession({ provider: false });
    renderWithClient(<DashboardOverview />);

    expect(await screen.findByRole("heading", { name: "Halo, Budi Santoso" })).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "Jadi provider" })).toHaveAttribute("href", "/dashboard/profil");
    const orders = within(screen.getByRole("region", { name: "Pesanan" }));
    expect(orders.getByText("Lihat status dan riwayat pesanan Anda.")).toBeInTheDocument();
    expect(orders.getByRole("link", { name: "Lihat pesanan" })).toHaveAttribute("href", "/dashboard/pesanan");
    expect(orders.getByRole("link", { name: "Cari jasa" })).toHaveAttribute("href", "/cari");
  });

  it("menampilkan status dan jumlah layanan provider", async () => {
    mockSession({ provider: true });
    server.use(http.get(`${API}/catalog/services`, () => serviceListResponse(2)));
    renderWithClient(<DashboardOverview />);

    const card = await screen.findByRole("region", { name: "Provider" });
    expect(await within(card).findByText("Menunggu verifikasi")).toBeInTheDocument();
    expect(await within(card).findByText("2")).toBeInTheDocument();
    expect(within(card).getByText("Belum ada ulasan")).toBeInTheDocument();
  });
});

describe("getDashboardNavGroups", () => {
  it("menyesuaikan grup Provider dengan profil provider", () => {
    expect(getDashboardNavGroups(undefined).map((group) => group.label)).toEqual(["Customer"]);
    expect(getDashboardNavGroups(false)[1]?.items.map((item) => item.label)).toEqual(["Jadi Provider"]);
    expect(getDashboardNavGroups(true)[1]?.items.map((item) => item.label)).toEqual([
      "Layanan Saya",
      "Pesanan Masuk",
      "Profil Provider",
    ]);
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

