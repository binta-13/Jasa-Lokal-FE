import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it, vi } from "vitest";

import { API, fail, mockSession, ok, providerProfile, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import { queryKeys } from "@/lib/api/query-keys";
import { server } from "@/mocks/server";

import { ProviderProfilePage } from "./provider-profile-page";

const id = (n: number) => `40934aeb-47fa-4ca9-a36c-${String(n).padStart(12, "0")}`;
const catalogItem = (n: number) => ({ id: id(n), name: `Kategori ${n}`, slug: `kategori-${n}`, parentId: null });
const range = (count: number) => Array.from({ length: count }, (_, index) => catalogItem(index + 1));
const ref = ({ id, name, slug }: ReturnType<typeof catalogItem>) => ({ id, name, slug });

/** BE tiruan yang menyimpan kategori. `respond` mengganti respons PUT. */
async function setup({ catalog = range(3), saved = [catalogItem(1)] } = {}) {
  const be = { catalog, saved: saved.map(ref), bodies: [] as { categoryIds: string[] }[], respond: undefined as (() => Response) | undefined };
  mockSession({ provider: true });
  server.use(
    http.get(`${API}/provider/me`, () => ok({ ...providerProfile, categories: be.saved })),
    http.get(`${API}/catalog/categories`, () => ok(be.catalog)),
    http.put<never, { categoryIds: string[] }>(`${API}/provider/me/categories`, async ({ request }) => {
      const body = await request.json();
      be.bodies.push(body);
      if (be.respond) return be.respond();
      be.saved = be.catalog.filter((item) => body.categoryIds.includes(item.id)).map(ref);
      return ok(be.saved);
    }),
  );
  const { queryClient } = renderWithClient(<ProviderProfilePage />);
  const region = within(await screen.findByRole("region", { name: "Kategori" }));
  await region.findByRole("group", { name: "Kategori jasa" });
  return { be, region, queryClient };
}

type Region = Awaited<ReturnType<typeof setup>>["region"];
const box = (region: Region, name: string) => region.getByRole("checkbox", { name });
const save = (region: Region) => region.getByRole("button", { name: "Simpan kategori" });
const checked = (region: Region) =>
  region.getAllByRole<HTMLInputElement>("checkbox").filter((input) => input.checked).map((input) => input.labels?.[0]?.textContent);

describe("CategoryForm", () => {
  it("pilihan awal dari profil, lalu simpan sekali walau diklik dua kali", async () => {
    const { be, region, queryClient } = await setup();
    const invalidate = vi.spyOn(queryClient, "invalidateQueries");
    expect(checked(region)).toEqual(["✓Kategori 1"]);
    expect(save(region)).toBeDisabled();

    // Memilih lalu melepas kategori yang sama bukan perubahan.
    fireEvent.click(box(region, "Kategori 2"));
    fireEvent.click(box(region, "Kategori 2"));
    expect(save(region)).toBeDisabled();

    fireEvent.click(box(region, "Kategori 3"));
    fireEvent.click(save(region));
    fireEvent.click(save(region));
    expect(await screen.findByText("Kategori disimpan")).toBeInTheDocument();
    expect(be.bodies).toEqual([{ categoryIds: [id(1), id(3)] }]);
    expect(checked(region)).toEqual(["✓Kategori 1", "✓Kategori 3"]);
    expect(save(region)).toBeDisabled();
    // Prefix ini mencakup profil sendiri dan direktori provider.
    expect(invalidate).toHaveBeenCalledWith({ queryKey: queryKeys.provider.all });
  });

  it("setelah 10 terpilih sisanya nonaktif, dan aktif lagi setelah satu dilepas", async () => {
    const { region } = await setup({ catalog: range(12), saved: range(9) });
    fireEvent.click(box(region, "Kategori 10"));
    expect(region.getByText(/^10 dari 10 kategori dipilih\. Lepas salah satu/)).toBeInTheDocument();
    expect(box(region, "Kategori 11")).toBeDisabled();
    expect(box(region, "Kategori 10")).toBeEnabled();

    fireEvent.click(box(region, "Kategori 1"));
    expect(box(region, "Kategori 11")).toBeEnabled();
  });

  it("kategori tersimpan yang tidak ada di katalog tetap terlihat dan bisa dilepas", async () => {
    const { be, region } = await setup({ saved: [catalogItem(1), catalogItem(9)] });
    const missing = box(region, "Kategori 9 (tidak tersedia)");
    expect(missing).toBeChecked();
    expect(region.getByText(/sudah dihapus dari katalog/)).toBeInTheDocument();

    fireEvent.click(missing);
    expect(region.queryByText(/sudah dihapus dari katalog/)).not.toBeInTheDocument();
    fireEvent.click(save(region));
    await waitFor(() => expect(be.bodies).toEqual([{ categoryIds: [id(1)] }]));
  });

  it("CATEGORY_NOT_FOUND: katalog dimuat ulang dan pilihan yang hilang ditandai", async () => {
    const { be, region } = await setup();
    fireEvent.click(box(region, "Kategori 3"));
    be.catalog = range(2);
    be.respond = () => fail(400, "CATEGORY_NOT_FOUND", "Sebagian kategori tidak ditemukan");
    fireEvent.click(save(region));
    expect(await screen.findByText("Sebagian kategori tidak ditemukan")).toBeInTheDocument();
    expect(await region.findByRole("checkbox", { name: "Kategori 3 (tidak tersedia)" })).toBeChecked();
  });

  it("CATALOG_UNAVAILABLE: pesan tampil, pilihan utuh, dan bisa disimpan lagi", async () => {
    const { be, region } = await setup();
    fireEvent.click(box(region, "Kategori 2"));
    be.respond = () => fail(503, "CATALOG_UNAVAILABLE", "Data kategori sedang tidak tersedia");
    fireEvent.click(save(region));
    expect(await screen.findByText("Data kategori sedang tidak tersedia")).toBeInTheDocument();
    expect(checked(region)).toEqual(["✓Kategori 1", "✓Kategori 2"]);

    be.respond = undefined;
    await waitFor(() => expect(save(region)).toBeEnabled());
    fireEvent.click(save(region));
    expect(await screen.findByText("Kategori disimpan")).toBeInTheDocument();
    expect(be.bodies).toHaveLength(2);
  });

  it("daftar gagal dimuat: tanpa tombol simpan, lalu tampil lewat Coba lagi", async () => {
    mockSession({ provider: true });
    server.use(http.get(`${API}/catalog/categories`, () => fail(503, "UPSTREAM_UNAVAILABLE", "Layanan sibuk")));
    renderWithClient(<ProviderProfilePage />);
    const region = within(await screen.findByRole("region", { name: "Kategori" }));
    expect(await region.findByText("Gagal memuat daftar kategori")).toBeInTheDocument();
    expect(region.queryByRole("button", { name: "Simpan kategori" })).not.toBeInTheDocument();

    server.use(http.get(`${API}/catalog/categories`, () => ok(range(2))));
    fireEvent.click(region.getByRole("button", { name: "Coba lagi" }));
    expect(await region.findByRole("checkbox", { name: "Kategori 1" })).not.toBeChecked();
  });
});
