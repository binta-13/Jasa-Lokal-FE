import { render, screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { API, fail, ok, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import { server } from "@/mocks/server";

import ProviderNotFound from "./not-found";
import ProviderPage, { generateMetadata } from "./page";

// notFound() asli melempar error khusus Next; di sini cukup dibuktikan bahwa ia dipanggil.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

const ID = "p-1";
const params = (id = ID) => ({ params: Promise.resolve({ id }) });

const provider = {
  id: ID,
  displayName: "Budi Teknik",
  bio: "Servis AC rumah dan kantor sejak 2015.",
  city: "Bandung",
  latitude: null,
  longitude: null,
  ratingAvg: "4.8",
  ratingCount: 3,
  createdAt: "2026-12-01T00:00:00.000Z",
  categories: [
    { id: "c-1", name: "Servis AC", slug: "servis-ac" },
    { id: "c-2", name: "Elektronik", slug: "elektronik" },
    { id: "c-3", name: "Kebersihan", slug: "kebersihan" },
  ],
};

const services = [
  {
    id: "s-1",
    providerId: ID,
    categoryId: "c-1",
    title: "Cuci AC",
    description: "Cuci AC split.",
    priceType: "FIXED",
    price: "75000",
    isActive: true,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  },
];

// Seperti respons BE, termasuk id yang tidak boleh sampai ke halaman publik.
const review = {
  reviewId: "r-1",
  orderId: "order-rahasia",
  providerId: ID,
  customerId: "customer-rahasia",
  rating: 5,
  comment: "Rapi dan cepat",
  createdAt: "2026-12-24T03:00:00.000Z",
};
const reviewsOk = () =>
  HttpResponse.json({ data: [review], error: null, meta: { total: 1, page: 1, pageSize: 10 } });

function mockApi(
  providerResponse: (info: { request: Request }) => Response = () => ok(provider),
  reviewsResponse: () => Response = reviewsOk,
) {
  server.use(
    http.get(`${API}/provider/:id`, providerResponse),
    http.get(`${API}/catalog/services`, () => HttpResponse.json({ data: services, error: null, meta: { count: 1 } })),
    http.get(`${API}/review/reviews/provider/:id`, reviewsResponse),
  );
}

describe("generateMetadata /provider/[id]", () => {
  it("membangun judul, deskripsi, canonical, dan Open Graph dari profil", async () => {
    mockApi();
    const title = "Budi Teknik, Servis AC, Elektronik di Bandung";
    const description = "Servis AC rumah dan kantor sejak 2015.";
    expect(await generateMetadata(params())).toEqual({
      title,
      description,
      alternates: { canonical: "/provider/p-1" },
      openGraph: { title, description, url: "/provider/p-1", type: "profile", siteName: "JasaKita" },
    });
  });

  it("memotong bio panjang dan memakai deskripsi cadangan bila bio kosong", async () => {
    mockApi(() => ok({ ...provider, bio: "kata ".repeat(60) }));
    const long = await generateMetadata(params());
    expect(String(long.description).length).toBeLessThanOrEqual(155);
    expect(String(long.description)).toMatch(/kata…$/);

    mockApi(() => ok({ ...provider, bio: null, categories: [] }));
    expect(await generateMetadata(params())).toMatchObject({
      title: "Budi Teknik di Bandung",
      description: "Budi Teknik, penyedia jasa terverifikasi di Bandung. Lihat layanan dan harga di JasaKita.",
    });
  });

  it("memakai metadata umum tanpa indeks saat BE gagal", async () => {
    mockApi(() => fail(500, "INTERNAL_ERROR", "Gagal"));
    expect(await generateMetadata(params())).toEqual({ title: "Profil provider", robots: { index: false } });
  });

  it("memanggil notFound() saat BE mengembalikan 404", async () => {
    mockApi(() => fail(404, "PROVIDER_NOT_FOUND", "Tidak ditemukan"));
    await expect(generateMetadata(params())).rejects.toThrow("NEXT_NOT_FOUND");
  });
});

describe("ProviderPage", () => {
  it("merender profil dan layanan dari data prefetch server tanpa loading", async () => {
    mockApi();
    const ui = await ProviderPage(params());
    renderWithClient(ui);

    // getBy (sinkron) tanpa menunggu: data sudah ada dari hydration, bukan dari fetch client.
    expect(screen.getByRole("heading", { level: 1, name: "Budi Teknik" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Cuci AC" })).toBeInTheDocument();
    expect(screen.getByText("Rp 75.000")).toBeInTheDocument();
  });

  it("merender ulasan dari server tanpa customerId dan orderId di data dehydrate maupun DOM", async () => {
    mockApi();
    const ui = await ProviderPage(params());
    const dehydrated = JSON.stringify(ui.props.children.props.state);
    expect(dehydrated).toContain("Rapi dan cepat");
    expect(dehydrated).not.toMatch(/rahasia|customerId|orderId/);

    const { container } = renderWithClient(ui);
    expect(screen.getByText("Rapi dan cepat")).toBeInTheDocument();
    expect(container.innerHTML).not.toContain("rahasia");
  });

  it("ulasan gagal di server: profil dan layanan tetap tampil, lalu browser mengambil ulang", async () => {
    mockApi(undefined, () => fail(503, "UPSTREAM_UNAVAILABLE", "Gagal"));
    const ui = await ProviderPage(params());
    mockApi();
    renderWithClient(ui);
    expect(screen.getByRole("heading", { level: 1, name: "Budi Teknik" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: "Cuci AC" })).toBeInTheDocument();
    expect(await screen.findByText("Rapi dan cepat")).toBeInTheDocument();
  });

  it("meng-encode id di URL BE", async () => {
    const urls: string[] = [];
    mockApi(({ request }) => {
      urls.push(new URL(request.url).pathname);
      return ok(provider);
    });
    await ProviderPage(params("a b/c"));
    expect(urls).toEqual(["/api/v1/provider/a%20b%2Fc"]);
  });

  it("memanggil notFound() saat BE mengembalikan 404", async () => {
    mockApi(() => fail(404, "PROVIDER_NOT_FOUND", "Tidak ditemukan"));
    await expect(ProviderPage(params())).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("tetap merender saat BE gagal agar client mengambil ulang", async () => {
    mockApi(() => fail(500, "INTERNAL_ERROR", "Gagal"));
    const ui = await ProviderPage(params());
    renderWithClient(ui);
    // Data tidak di-dehydrate: client mulai dari skeleton.
    expect(screen.getByText("Memuat profil provider…").closest("[role=status]")).toHaveAttribute("aria-busy", "true");
  });
});

describe("ProviderNotFound", () => {
  it("menjelaskan provider tidak ditemukan dan mengarah ke pencarian", () => {
    render(<ProviderNotFound />);
    expect(screen.getByRole("heading", { level: 1, name: "Provider tidak ditemukan" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kembali ke pencarian" })).toHaveAttribute("href", "/cari");
  });
});
