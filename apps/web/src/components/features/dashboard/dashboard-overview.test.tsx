import { fireEvent, screen, within } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it, vi } from "vitest";

import { server } from "@/mocks/server";

import { DashboardOverview } from "./dashboard-overview";
import { API, fail, mockSession, renderWithClient } from "./dashboard-test-utils";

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
