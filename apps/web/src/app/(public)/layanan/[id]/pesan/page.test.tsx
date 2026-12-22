import { screen } from "@testing-library/react";
import { delay, http } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { API, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import { server } from "@/mocks/server";

import OrderServicePage, { metadata } from "./page";

// notFound() asli melempar error khusus Next; di sini cukup dibuktikan bahwa ia dipanggil.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

const ID = "55555555-0000-4000-8000-000000000001";
const params = (id = ID) => ({ params: Promise.resolve({ id }) });

describe("halaman /layanan/[id]/pesan", () => {
  afterEach(() => server.events.removeAllListeners());

  it("tidak diindeks mesin pencari", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });

  it("id bukan UUID langsung not-found tanpa memanggil BE", async () => {
    const requests: string[] = [];
    server.events.on("request:start", ({ request }) => {
      requests.push(request.url);
    });
    await expect(OrderServicePage(params("abc"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(requests).toEqual([]);
  });

  it("h1 dan tautan kembali tampil selama sesi masih diperiksa", async () => {
    server.use(http.get(`${API}/auth/me`, () => delay("infinite")));
    renderWithClient(await OrderServicePage(params()));

    expect(screen.getByRole("heading", { level: 1, name: "Pesan layanan" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kembali ke detail layanan" })).toHaveAttribute("href", `/layanan/${ID}`);
    expect(screen.getByText("Memuat…").closest("[role=status]")).toHaveAttribute("aria-busy", "true");
  });
});
