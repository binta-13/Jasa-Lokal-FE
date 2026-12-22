import { render, screen } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it, vi } from "vitest";

import { API, fail, ok, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import { server } from "@/mocks/server";

import ServiceNotFound from "./not-found";
import ServicePage, { generateMetadata } from "./page";

// notFound() asli melempar error khusus Next; di sini cukup dibuktikan bahwa ia dipanggil.
vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

const ID = "55555555-0000-4000-8000-000000000001";
const PROVIDER_ID = "33333333-0000-4000-8000-000000000001";
const params = (id = ID) => ({ params: Promise.resolve({ id }) });

const service = {
  id: ID,
  providerId: PROVIDER_ID,
  categoryId: "c-1",
  title: "Deep Cleaning Rumah Tipe 36",
  description: "Pembersihan menyeluruh lantai, kamar mandi, dapur, dan jendela.",
  priceType: "FIXED",
  price: "350000",
  isActive: true,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

const provider = {
  id: PROVIDER_ID,
  displayName: "Bersih Jaya",
  bio: null,
  city: "Bandung",
  latitude: null,
  longitude: null,
  ratingAvg: "4.8",
  ratingCount: 3,
  createdAt: "2026-12-01T00:00:00.000Z",
  categories: [],
};

const categories = [{ id: "c-1", name: "Kebersihan", slug: "kebersihan", parentId: null }];

type Handler = () => Response;

/** Mencatat setiap request ke BE agar tes bisa membuktikan BE tidak dipanggil. */
function mockApi({ serviceRes = () => ok(service), providerRes = () => ok(provider) }: {
  serviceRes?: Handler;
  providerRes?: Handler;
} = {}) {
  const calls: string[] = [];
  const track = (handler: Handler) => ({ request }: { request: Request }) => {
    calls.push(new URL(request.url).pathname);
    return handler();
  };
  server.use(
    http.get(`${API}/catalog/services/:id`, track(serviceRes)),
    http.get(`${API}/provider/:id`, track(providerRes)),
    http.get(`${API}/catalog/categories`, () => ok(categories)),
  );
  return calls;
}

describe("generateMetadata /layanan/[id]", () => {
  it("membangun judul, deskripsi, canonical, dan Open Graph dari layanan dan provider", async () => {
    mockApi();
    const title = "Deep Cleaning Rumah Tipe 36 oleh Bersih Jaya di Bandung";
    const description = service.description;
    const url = `/layanan/${ID}`;
    expect(await generateMetadata(params())).toEqual({
      title,
      description,
      alternates: { canonical: url },
      openGraph: { title, description, url, type: "website", siteName: "JasaKita" },
    });
  });

  it("memakai judul layanan saja bila provider gagal dimuat (bukan 404)", async () => {
    mockApi({ providerRes: () => fail(500, "INTERNAL_ERROR", "Gagal") });
    expect(await generateMetadata(params())).toMatchObject({ title: service.title });
  });

  it("memakai metadata umum tanpa indeks saat BE gagal", async () => {
    mockApi({ serviceRes: () => fail(500, "INTERNAL_ERROR", "Gagal") });
    expect(await generateMetadata(params())).toEqual({ title: "Detail layanan", robots: { index: false } });
  });
});

describe("ServicePage", () => {
  it("merender layanan dan provider dari data prefetch server tanpa loading", async () => {
    mockApi();
    renderWithClient(await ServicePage(params()));

    // getBy (sinkron): data sudah ada dari hydration, bukan dari fetch client.
    expect(screen.getByRole("heading", { level: 1, name: service.title })).toBeInTheDocument();
    expect(screen.getByText("Rp 350.000")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kebersihan" })).toHaveAttribute("href", "/cari?category=kebersihan");
    expect(screen.getByRole("link", { name: "Lihat profil Bersih Jaya" })).toHaveAttribute(
      "href",
      `/provider/${PROVIDER_ID}`,
    );
  });

  it("id bukan UUID memanggil notFound() tanpa memanggil BE", async () => {
    const calls = mockApi();
    await expect(generateMetadata(params("abc"))).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(ServicePage(params("abc"))).rejects.toThrow("NEXT_NOT_FOUND");
    expect(calls).toEqual([]);
  });

  it("menerima UUID di luar versi RFC (validasi longgar seperti Postgres)", async () => {
    const loose = "00000000-0000-0000-0000-000000000000";
    const calls = mockApi({ serviceRes: () => ok({ ...service, id: loose }) });
    await ServicePage(params(loose));
    expect(calls[0]).toBe(`/api/v1/catalog/services/${loose}`);
  });

  it.each([
    ["404 layanan dari BE", { serviceRes: () => fail(404, "SERVICE_NOT_FOUND", "Tidak ditemukan") }],
    ["layanan nonaktif", { serviceRes: () => ok({ ...service, isActive: false }) }],
    ["404 provider", { providerRes: () => fail(404, "PROVIDER_NOT_FOUND", "Tidak ditemukan") }],
  ])("%s memanggil notFound()", async (_, overrides) => {
    mockApi(overrides);
    await expect(generateMetadata(params())).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(ServicePage(params())).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("500 dari BE tetap merender agar client mengambil ulang", async () => {
    mockApi({ serviceRes: () => fail(500, "INTERNAL_ERROR", "Gagal") });
    renderWithClient(await ServicePage(params()));
    // Data tidak di-dehydrate: client mulai dari skeleton.
    expect(screen.getByText("Memuat detail layanan…").closest("[role=status]")).toHaveAttribute("aria-busy", "true");
  });
});

describe("ServiceNotFound", () => {
  it("menjelaskan layanan tidak ditemukan dan mengarah ke pencarian", () => {
    render(<ServiceNotFound />);
    expect(screen.getByRole("heading", { level: 1, name: "Layanan tidak ditemukan" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kembali ke pencarian" })).toHaveAttribute("href", "/cari");
  });
});
