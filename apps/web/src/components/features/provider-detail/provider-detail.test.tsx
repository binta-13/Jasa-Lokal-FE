import { fireEvent, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
// Boundary yang sama dengan yang dipasang App Router di segmen yang punya not-found.tsx.
// Import internal Next, hanya untuk tes: membuktikan notFound() dari client component tertangkap.
import { HTTPAccessFallbackBoundary } from "next/dist/client/components/http-access-fallback/error-boundary";
import { describe, expect, it, vi } from "vitest";

import ProviderNotFound from "@/app/(public)/provider/[id]/not-found";
import { API, fail, ok, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import { server } from "@/mocks/server";

import { ProviderDetail } from "./provider-detail";

const ID = "p-1";

const providerFixture = {
  id: ID,
  displayName: "Budi Teknik",
  bio: "Servis AC rumah dan kantor sejak 2015.",
  city: "Bandung",
  latitude: "-6.9",
  longitude: "107.6",
  ratingAvg: "4.55",
  ratingCount: 12,
  createdAt: "2026-12-01T00:00:00.000Z",
  categories: [{ id: "c-1", name: "Servis AC", slug: "servis-ac" }],
};

const service = (n: number, priceType: "FIXED" | "HOURLY", price: string) => ({
  id: `s-${n}`,
  providerId: ID,
  categoryId: "c-1",
  title: `Layanan ${n}`,
  description: `Deskripsi layanan ${n}`,
  priceType,
  price,
  isActive: true,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
});

const servicesOk = (data: ReturnType<typeof service>[]) =>
  HttpResponse.json({ data, error: null, meta: { count: data.length } });

function mockApi({
  provider = () => ok(providerFixture),
  services = () => servicesOk([service(1, "FIXED", "75000"), service(2, "HOURLY", "50000.00")]),
}: { provider?: () => Response; services?: () => Response } = {}) {
  server.use(
    http.get(`${API}/provider/${ID}`, provider),
    http.get(`${API}/catalog/services`, services),
    http.get(`${API}/review/reviews/provider/${ID}`, () =>
      HttpResponse.json({ data: [], error: null, meta: { total: 0, page: 1, pageSize: 10 } }),
    ),
  );
}

describe("ProviderDetail", () => {
  it("menampilkan profil, rating, kategori, dan layanan dengan harga", async () => {
    mockApi();
    renderWithClient(<ProviderDetail id={ID} />);

    expect(await screen.findByRole("heading", { level: 1, name: "Budi Teknik" })).toBeInTheDocument();
    expect(screen.getByText("Bandung")).toBeInTheDocument();
    expect(screen.getByText("Servis AC rumah dan kantor sejak 2015.")).toBeInTheDocument();
    expect(screen.getByText("4,6")).toBeInTheDocument();
    expect(screen.getByText(/12 ulasan/)).toBeInTheDocument();
    const chips = screen.getByRole("list", { name: "Kategori" });
    expect(within(chips).getByRole("link", { name: "Servis AC" })).toHaveAttribute("href", "/cari?category=servis-ac");

    const first = (await screen.findByRole("heading", { level: 3, name: "Layanan 1" })).closest("li") as HTMLElement;
    expect(first).toHaveTextContent("Rp 75.000");
    expect(within(first).getByRole("link", { name: "Layanan 1" })).toHaveAttribute("href", "/layanan/s-1");
    expect(first).not.toHaveTextContent("per jam");
    const second = screen.getByRole("heading", { level: 3, name: "Layanan 2" }).closest("li") as HTMLElement;
    expect(second).toHaveTextContent("Rp 50.000 per jam");

    // Belum bisa dipesan (JK-28): tidak ada tombol sama sekali.
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("memakai urutan heading h1, h2, h3", async () => {
    mockApi();
    renderWithClient(<ProviderDetail id={ID} />);

    await screen.findByRole("heading", { level: 3, name: "Layanan 2" });
    const levels = screen.getAllByRole("heading").map((heading) => Number(heading.tagName.slice(1)));
    expect(levels).toEqual([1, 2, 2, 3, 3, 2]);
  });

  it("menerima respons tanpa categories dan bio", async () => {
    const withoutCategories: Partial<typeof providerFixture> = { ...providerFixture };
    delete withoutCategories.categories;
    mockApi({ provider: () => ok({ ...withoutCategories, bio: null, ratingAvg: "0", ratingCount: 0 }) });
    renderWithClient(<ProviderDetail id={ID} />);

    expect(await screen.findByRole("heading", { level: 1, name: "Budi Teknik" })).toBeInTheDocument();
    expect(screen.getByText("Belum ada ulasan")).toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "Kategori" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Tentang" })).not.toBeInTheDocument();
  });

  const front = async (overrides: object) => {
    mockApi({ provider: () => ok({ ...providerFixture, ...overrides }) });
    renderWithClient(<ProviderDetail id={ID} />);
    const title = await screen.findByRole("heading", { level: 1 });
    return title.parentElement?.parentElement as HTMLElement;
  };

  it("papan depan memakai warna kategori pertama dan inisial sebagai hiasan", async () => {
    const board = await front({});
    expect(board).toHaveClass("bg-sun", "text-sun-foreground");
    expect(within(board).getByText("BT")).toHaveAttribute("aria-hidden", "true");
  });

  it.each([
    ["tanpa kategori", []],
    ["kategori tak dikenal", [{ id: "c-9", name: "Lainnya", slug: "constructor" }]],
  ])("%s: papan putih, bukan warna langit yang menyatu dengan latar", async (_, categories) => {
    const board = await front({ categories });
    expect(board).toHaveClass("bg-background");
    expect(board).not.toHaveClass("bg-sky");
  });

  it("kota kosong dan tanpa ulasan: tidak ada pemisah menggantung maupun rating 0", async () => {
    const board = await front({ city: "", ratingAvg: "0", ratingCount: 0 });
    expect(within(board).getByText("Belum ada ulasan").closest("p")?.textContent).toBe("Belum ada ulasan");
    expect(board).not.toHaveTextContent(/★|0,0|·/);
  });

  it("nama panjang dan banyak kategori: semua tampil dan bisa terpotong ke baris baru", async () => {
    const displayName = "PerusahaanPemeliharaanPendinginRuangan".repeat(3);
    const categories = Array.from({ length: 7 }, (_, i) => ({ id: `c-${i}`, name: `Kategori ${i}`, slug: `kategori-${i}` }));
    const board = await front({ displayName, city: "Kepulauan".repeat(5), categories });

    expect(within(board).getByRole("heading", { level: 1, name: displayName })).toHaveClass("wrap-anywhere");
    expect(within(board).getByText("Kepulauan".repeat(5)).closest("p")).toHaveClass("wrap-anywhere");
    const chips = within(board).getByRole("list", { name: "Kategori" });
    expect(chips).toHaveClass("flex-wrap");
    expect(within(chips).getAllByRole("link")).toHaveLength(7);
  });

  it("nama tanpa huruf memakai ikon kategori", async () => {
    const board = await front({ displayName: "***" });
    expect(board.querySelector("span[aria-hidden] > svg")).toBeInTheDocument();
  });

  it("menampilkan skeleton saat memuat", () => {
    mockApi();
    renderWithClient(<ProviderDetail id={ID} />);
    expect(screen.getByText("Memuat profil provider…").closest("[role=status]")).toHaveAttribute("aria-busy", "true");
  });

  it("menampilkan kondisi kosong bila provider belum punya layanan", async () => {
    mockApi({ services: () => servicesOk([]) });
    renderWithClient(<ProviderDetail id={ID} />);

    expect(await screen.findByText("Belum ada layanan")).toBeInTheDocument();
    expect(screen.getByText("Provider ini belum punya layanan aktif.")).toBeInTheDocument();
  });

  it("menampilkan error profil dan memuat ulang lewat Coba lagi", async () => {
    // providerQueryOptions mencoba ulang sekali, jadi dua panggilan pertama gagal.
    let calls = 0;
    mockApi({
      provider: () => (++calls <= 2 ? fail(500, "INTERNAL_ERROR", "Server sedang bermasalah.") : ok(providerFixture)),
    });
    renderWithClient(<ProviderDetail id={ID} />);

    // ToastProvider juga punya region role="alert" (kosong), jadi cari lewat pesannya.
    // Timeout lebih panjang: ada jeda retry bawaan TanStack (sekitar 1 detik).
    const message = await screen.findByText("Server sedang bermasalah.", {}, { timeout: 3000 });
    const alert = message.closest('[role="alert"]') as HTMLElement;
    expect(alert).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Profil provider" })).toBeInTheDocument();

    fireEvent.click(within(alert).getByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Budi Teknik" })).toBeInTheDocument();
  });

  it("error layanan hanya tampil di bagian layanan", async () => {
    mockApi({ services: () => fail(500, "INTERNAL_ERROR", "Layanan gagal dimuat.") });
    renderWithClient(<ProviderDetail id={ID} />);

    const section = (await screen.findByRole("heading", { level: 2, name: "Layanan dan harga" })).closest("section") as HTMLElement;
    expect(await within(section).findByRole("alert")).toHaveTextContent("Layanan gagal dimuat.");
    expect(screen.getByRole("heading", { level: 1, name: "Budi Teknik" })).toBeInTheDocument();
  });

  it("404 dari client memanggil notFound() yang ditangkap boundary not-found Next", async () => {
    // React melaporkan error yang ditangkap boundary ke console; bukan kegagalan tes.
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    mockApi({ provider: () => fail(404, "PROVIDER_NOT_FOUND", "Provider tidak ditemukan") });
    renderWithClient(
      <HTTPAccessFallbackBoundary notFound={<ProviderNotFound />}>
        <ProviderDetail id={ID} />
      </HTTPAccessFallbackBoundary>,
    );

    expect(await screen.findByRole("heading", { level: 1, name: "Provider tidak ditemukan" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kembali ke pencarian" })).toHaveAttribute("href", "/cari");
    consoleError.mockRestore();
  });
});
