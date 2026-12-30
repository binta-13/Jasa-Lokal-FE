import { fireEvent, screen, within } from "@testing-library/react";
import { http } from "msw";
// Boundary yang sama dengan yang dipasang App Router di segmen yang punya not-found.tsx.
import { HTTPAccessFallbackBoundary } from "next/dist/client/components/http-access-fallback/error-boundary";
import { describe, expect, it, vi } from "vitest";

import ServiceNotFound from "@/app/(public)/layanan/[id]/not-found";
import { API, fail, ok, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import { server } from "@/mocks/server";

import { ServiceDetail } from "./service-detail";

const ID = "55555555-0000-4000-8000-000000000001";
const PROVIDER_ID = "33333333-0000-4000-8000-000000000001";

const serviceFixture = {
  id: ID,
  providerId: PROVIDER_ID,
  categoryId: "c-1",
  title: "Bersih Kamar Mandi",
  description: "Kerak dan jamur dibersihkan.",
  priceType: "HOURLY",
  price: "50000.00",
  isActive: true,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

const providerFixture = {
  id: PROVIDER_ID,
  displayName: "Bersih Jaya",
  bio: null,
  city: "Bandung",
  latitude: null,
  longitude: null,
  ratingAvg: "0",
  ratingCount: 0,
  createdAt: "2026-12-01T00:00:00.000Z",
};

type Overrides = { service?: () => Response; provider?: () => Response };

/** Mengembalikan jumlah request ke endpoint detail layanan (id apa pun). */
function mockApi({ service = () => ok(serviceFixture), provider = () => ok(providerFixture) }: Overrides = {}) {
  const calls = { service: 0 };
  server.use(
    http.get(`${API}/catalog/services/:id`, () => {
      calls.service++;
      return service();
    }),
    http.get(`${API}/provider/${PROVIDER_ID}`, provider),
    http.get(`${API}/catalog/categories`, () => fail(500, "INTERNAL_ERROR", "Gagal")),
  );
  return calls;
}

const renderWithBoundary = (id = ID) =>
  renderWithClient(
    <HTTPAccessFallbackBoundary notFound={<ServiceNotFound />}>
      <ServiceDetail id={id} />
    </HTTPAccessFallbackBoundary>,
  );

describe("ServiceDetail", () => {
  it("menampilkan harga per jam, provider, dan tautan Pesan ke form order", async () => {
    mockApi();
    renderWithClient(<ServiceDetail id={ID} />);

    expect(await screen.findByRole("heading", { level: 1, name: "Bersih Kamar Mandi" })).toBeInTheDocument();
    expect(screen.getByText("Rp 50.000").nextElementSibling).toHaveTextContent(/^Per jam$/);
    expect(screen.getByText("Kerak dan jamur dibersihkan.")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Pesan layanan" })).toHaveAttribute("href", `/layanan/${ID}/pesan`);
    expect(screen.queryByText(/segera tersedia/)).not.toBeInTheDocument();

    expect(await screen.findByText("Belum ada ulasan")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Lihat profil Bersih Jaya" })).toHaveAttribute(
      "href",
      `/provider/${PROVIDER_ID}`,
    );
    // Kategori gagal dimuat: chip tidak tampil, halaman tetap utuh.
    expect(screen.queryByRole("link", { name: /kebersihan/i })).not.toBeInTheDocument();
  });

  it("judul panjang, harga besar, dan deskripsi beberapa paragraf tampil utuh", async () => {
    const title = "PembersihanMenyeluruh".repeat(9);
    const description = "Paragraf satu.\n\nParagraf dua.";
    mockApi({ service: () => ok({ ...serviceFixture, title, description, priceType: "FIXED", price: "9999999999.00" }) });
    renderWithClient(<ServiceDetail id={ID} />);

    expect(await screen.findByRole("heading", { level: 1, name: title })).toHaveClass("wrap-anywhere");
    expect(screen.getByText("Rp 9.999.999.999")).toHaveClass("wrap-anywhere", "text-2xl");
    const paragraph = screen.getByText(/Paragraf satu/);
    expect(paragraph.textContent).toBe(description);
    expect(paragraph).toHaveClass("whitespace-pre-line", "wrap-anywhere");
  });

  it("menampilkan skeleton saat memuat", () => {
    mockApi();
    renderWithClient(<ServiceDetail id={ID} />);
    expect(screen.getByText("Memuat detail layanan…").closest("[role=status]")).toHaveAttribute("aria-busy", "true");
  });

  it("500 layanan menampilkan ErrorState dan memuat ulang lewat Coba lagi", async () => {
    // serviceQueryOptions mencoba ulang sekali, jadi dua panggilan pertama gagal.
    let calls = 0;
    mockApi({
      service: () => (++calls <= 2 ? fail(500, "INTERNAL_ERROR", "Server sedang bermasalah.") : ok(serviceFixture)),
    });
    renderWithClient(<ServiceDetail id={ID} />);

    const message = await screen.findByText("Server sedang bermasalah.", {}, { timeout: 3000 });
    const alert = message.closest('[role="alert"]') as HTMLElement;
    expect(screen.getByRole("heading", { level: 1, name: "Detail layanan" })).toBeInTheDocument();

    fireEvent.click(within(alert).getByRole("button", { name: "Coba lagi" }));
    expect(await screen.findByRole("heading", { level: 1, name: "Bersih Kamar Mandi" })).toBeInTheDocument();
  });

  it("error provider (bukan 404) hanya tampil di bagian penyedia", async () => {
    mockApi({ provider: () => fail(500, "INTERNAL_ERROR", "Info penyedia gagal dimuat.") });
    renderWithClient(<ServiceDetail id={ID} />);

    const section = (await screen.findByRole("heading", { level: 2, name: "Penyedia jasa" })).closest(
      "section",
    ) as HTMLElement;
    expect(await within(section).findByText("Info penyedia gagal dimuat.", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(within(section).getByRole("button", { name: "Coba lagi" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Bersih Kamar Mandi" })).toBeInTheDocument();
    expect(screen.getByText("Rp 50.000")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Pesan layanan" })).toBeInTheDocument();
  });

  it.each<[string, string, Overrides]>([
    ["id bukan UUID", "abc", {}],
    ["404 layanan", ID, { service: () => fail(404, "SERVICE_NOT_FOUND", "Tidak ditemukan") }],
    ["layanan nonaktif", ID, { service: () => ok({ ...serviceFixture, isActive: false }) }],
    ["404 provider", ID, { provider: () => fail(404, "PROVIDER_NOT_FOUND", "Tidak ditemukan") }],
  ])("%s menampilkan halaman not-found", async (_, id, overrides) => {
    // React melaporkan error yang ditangkap boundary ke console; bukan kegagalan tes.
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const calls = mockApi(overrides);
    renderWithBoundary(id);

    expect(await screen.findByRole("heading", { level: 1, name: "Layanan tidak ditemukan" })).toBeInTheDocument();
    // Id tidak valid tidak boleh sampai ke BE (BE menjawab 500).
    expect(calls.service).toBe(id === ID ? 1 : 0);
    consoleError.mockRestore();
  });
});
