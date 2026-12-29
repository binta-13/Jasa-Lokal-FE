import { fireEvent, screen, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { API, fail, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import { server } from "@/mocks/server";

import { ProviderSearch } from "./provider-search";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const provider = (n: number, ratingCount = 10) => ({
  id: `p-${n}`,
  displayName: `Provider ${n}`,
  bio: `Bio provider ${n}`,
  city: "Bandung",
  latitude: "-6.9",
  longitude: "107.6",
  ratingAvg: "4.55",
  ratingCount,
  createdAt: "2026-12-01T00:00:00.000Z",
  categories: [
    { id: "c-1", name: "Kebersihan", slug: "kebersihan" },
    { id: "c-2", name: "Cuci Sofa & Kasur", slug: "cuci-sofa-kasur" },
  ],
});

/** Region status hasil (sr-only). Region toast juga ber-role status, tetapi berupa div berlabel. */
const resultsStatus = () =>
  screen.getAllByRole("status").find((element) => element.tagName === "P") as HTMLElement;
const notStatus = ":not([role=status])";
const chips = () => screen.getByRole("navigation", { name: "Kategori" });
const chip = async (name: string) => within(chips()).findByRole("link", { name });

const categoryOptions = [
  { id: "c-1", name: "Kebersihan", slug: "kebersihan", providerCount: 3 },
  { id: "c-2", name: "Cuci Sofa & Kasur", slug: "cuci-sofa-kasur", providerCount: 1 },
];

function mockList(data: ReturnType<typeof provider>[], meta: { page: number; total: number; totalPages: number }) {
  server.use(
    http.get(`${API}/provider/categories`, () =>
      HttpResponse.json({ data: categoryOptions, error: null, meta: { count: categoryOptions.length } }),
    ),
    http.get(`${API}/provider`, () => HttpResponse.json({ data, error: null, meta: { limit: 12, ...meta } })),
  );
}

describe("ProviderSearch", () => {
  afterEach(() => push.mockClear());

  it("menampilkan provider dengan rating dan pagination", async () => {
    mockList([provider(1), provider(2, 0)], { page: 2, total: 26, totalPages: 3 });
    renderWithClient(<ProviderSearch filters={{ q: "ac", sort: "rating", page: 2 }} />);

    expect(await screen.findByText("26 provider ditemukan")).toBeInTheDocument();
    // Diumumkan lewat region status yang selalu ter-render, bukan lewat aria-live di heading.
    expect(resultsStatus()).toHaveTextContent("26 provider ditemukan, halaman 2 dari 3");
    expect(screen.getByRole("heading", { name: "26 provider ditemukan" })).not.toHaveAttribute("aria-live");
    const card = (name: string) => screen.getByRole("heading", { name }).closest("li") as HTMLElement;
    expect(within(card("Provider 1")).getByText("4,6")).toBeInTheDocument();
    expect(within(card("Provider 2")).getByText("Belum ada ulasan")).toBeInTheDocument();

    const nav = screen.getByRole("navigation", { name: "Halaman hasil" });
    expect(within(nav).getByRole("link", { name: "Sebelumnya" })).toHaveAttribute("href", "/cari?q=ac");
    expect(within(nav).getByRole("link", { name: "Berikutnya" })).toHaveAttribute("href", "/cari?q=ac&page=3");
    expect(within(nav).getByText("Halaman 2 dari 3")).toBeInTheDocument();
  });

  it("mengumumkan status memuat lalu jumlah hasil satu halaman", async () => {
    mockList([provider(1)], { page: 1, total: 1, totalPages: 1 });
    renderWithClient(<ProviderSearch filters={{ sort: "rating", page: 1 }} />);

    expect(resultsStatus()).toHaveTextContent("Memuat hasil…");
    await screen.findByText("1 provider ditemukan", { selector: "h2" });
    expect(resultsStatus()).toHaveTextContent(/^1 provider ditemukan$/);
  });

  it("menampilkan kategori provider sebagai link filter", async () => {
    mockList([provider(1)], { page: 1, total: 1, totalPages: 1 });
    renderWithClient(<ProviderSearch filters={{ sort: "rating", page: 1 }} />);

    expect(await screen.findByRole("link", { name: "Provider 1" })).toHaveAttribute("href", "/provider/p-1");
    const chips = await screen.findByRole("list", { name: "Kategori Provider 1" });
    expect(within(chips).getByRole("link", { name: "Cuci Sofa & Kasur" })).toHaveAttribute(
      "href",
      "/cari?category=cuci-sofa-kasur",
    );
  });

  it("memilih chip kategori mempertahankan kata kunci, kota, dan urutan, lalu kembali ke halaman 1", async () => {
    mockList([provider(1)], { page: 3, total: 30, totalPages: 3 });
    renderWithClient(<ProviderSearch filters={{ q: "ac", city: "Bandung", sort: "newest", page: 3 }} />);

    expect(await chip("Kebersihan (3)")).toHaveAttribute(
      "href",
      "/cari?q=ac&city=Bandung&category=kebersihan&sort=newest",
    );
    expect(await chip("Cuci Sofa & Kasur (1)")).not.toHaveAttribute("aria-current");
  });

  it("menandai chip aktif dan melepasnya tanpa mengubah filter lain", async () => {
    mockList([provider(1)], { page: 2, total: 13, totalPages: 2 });
    renderWithClient(
      <ProviderSearch filters={{ q: "ac", city: "Bandung", category: "kebersihan", sort: "newest", page: 2 }} />,
    );

    // Nama tautan menjelaskan aksinya, jadi status aktif tidak hanya dibedakan warna.
    const active = await chip("Kebersihan (3), hapus filter");
    expect(active).toHaveAttribute("aria-current", "true");
    expect(active).toHaveAttribute("href", "/cari?q=ac&city=Bandung&sort=newest");
    expect(chips().querySelectorAll("[aria-current]")).toHaveLength(1);
    expect(await chip("Cuci Sofa & Kasur (1)")).toHaveAttribute(
      "href",
      "/cari?q=ac&city=Bandung&category=cuci-sofa-kasur&sort=newest",
    );
  });

  it("mengirim form mempertahankan kategori yang sedang aktif", async () => {
    mockList([provider(1)], { page: 2, total: 13, totalPages: 2 });
    renderWithClient(<ProviderSearch filters={{ category: "kebersihan", sort: "rating", page: 2 }} />);

    fireEvent.change(screen.getByRole("searchbox", { name: "Kata kunci" }), { target: { value: "sofa" } });
    fireEvent.click(screen.getByRole("button", { name: "Cari" }));
    expect(push).toHaveBeenCalledWith("/cari?q=sofa&category=kebersihan");
  });

  it.each(["servis-ac", "constructor"])("tetap menampilkan slug %s yang tidak dikenal BE agar bisa dilepas", async (slug) => {
    mockList([], { page: 1, total: 0, totalPages: 0 });
    renderWithClient(<ProviderSearch filters={{ q: "ac", category: slug, sort: "rating", page: 1 }} />);

    expect(await screen.findByText("Provider tidak ditemukan", { selector: notStatus })).toBeInTheDocument();
    await chip("Kebersihan (3)");
    const active = await chip(`${slug}, hapus filter`);
    expect(active).toHaveAttribute("aria-current", "true");
    expect(active).toHaveAttribute("href", "/cari?q=ac");
  });

  it("tetap menampilkan hasil dan form bila daftar kategori gagal dimuat", async () => {
    mockList([provider(1)], { page: 1, total: 1, totalPages: 1 });
    server.use(http.get(`${API}/provider/categories`, () => fail(500, "INTERNAL_ERROR", "Gagal")));
    renderWithClient(<ProviderSearch filters={{ category: "kebersihan", sort: "rating", page: 1 }} />);

    expect(await screen.findByRole("link", { name: "Provider 1" })).toBeInTheDocument();
    expect(await chip("kebersihan, hapus filter")).toHaveAttribute("href", "/cari");
    expect(screen.queryByRole("button", { name: "Coba lagi" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox", { name: "Kota" }), { target: { value: "Jakarta" } });
    fireEvent.click(screen.getByRole("button", { name: "Cari" }));
    expect(push).toHaveBeenCalledWith("/cari?city=Jakarta&category=kebersihan");
  });

  it("mengirim filter baru ke URL dan kembali ke halaman 1", async () => {
    mockList([provider(1)], { page: 2, total: 13, totalPages: 2 });
    renderWithClient(<ProviderSearch filters={{ sort: "rating", page: 2 }} />);
    await screen.findByText("13 provider ditemukan");

    fireEvent.change(screen.getByRole("searchbox", { name: "Kata kunci" }), { target: { value: "bersih" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Kota" }), { target: { value: "Jakarta" } });
    fireEvent.change(screen.getByRole("combobox", { name: "Urutkan" }), { target: { value: "newest" } });
    fireEvent.click(screen.getByRole("button", { name: "Cari" }));

    expect(push).toHaveBeenCalledWith("/cari?q=bersih&city=Jakarta&sort=newest");
  });

  it("menampilkan kondisi kosong dengan tombol hapus filter", async () => {
    mockList([], { page: 1, total: 0, totalPages: 0 });
    renderWithClient(<ProviderSearch filters={{ city: "Medan", sort: "rating", page: 1 }} />);

    expect(await screen.findByText("Provider tidak ditemukan", { selector: notStatus })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Hapus filter" })).toHaveAttribute("href", "/cari");
    expect(resultsStatus()).toHaveTextContent("Provider tidak ditemukan");
  });

  it("membedakan halaman di luar jangkauan dari hasil kosong", async () => {
    mockList([], { page: 9, total: 5, totalPages: 1 });
    renderWithClient(<ProviderSearch filters={{ sort: "rating", page: 9 }} />);

    expect(await screen.findByText("Halaman tidak ditemukan", { selector: notStatus })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ke halaman pertama" })).toHaveAttribute("href", "/cari");
    expect(resultsStatus()).toHaveTextContent("Halaman tidak ditemukan");
  });

  it("menampilkan error dengan tombol coba lagi", async () => {
    mockList([], { page: 1, total: 0, totalPages: 0 });
    server.use(http.get(`${API}/provider`, () => fail(400, "VALIDATION_ERROR", "page minimal 1, limit 1-50")));
    renderWithClient(<ProviderSearch filters={{ sort: "rating", page: 1 }} />);

    expect(await screen.findByText("page minimal 1, limit 1-50", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Coba lagi" })).toBeInTheDocument();
  });
});
