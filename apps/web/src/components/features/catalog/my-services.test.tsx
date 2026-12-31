import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import {
  API,
  fail,
  mockSession,
  ok,
  providerProfile,
  renderWithClient,
} from "@/components/features/dashboard/dashboard-test-utils";
import { providerServicesQueryOptions } from "@/lib/api/catalog";
import { server } from "@/mocks/server";

import { MyServices } from "./my-services";

const categories = [
  { id: "c-1", name: "Elektronik", slug: "elektronik", parentId: null },
  { id: "c-2", name: "Service AC", slug: "service-ac", parentId: "c-1" },
];

const service = {
  id: "s-1",
  providerId: "p-1",
  categoryId: "c-2",
  title: "Cuci AC Split",
  description: "Cuci unit indoor dan outdoor.",
  priceType: "FIXED",
  price: "75000",
  isActive: true,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

const inactive = { ...service, id: "s-2", title: "Les Bahasa", isActive: false };

const setVerification = (verificationStatus: string) =>
  server.use(http.get(`${API}/provider/me`, () => ok({ ...providerProfile, verificationStatus })));

const section = (name: string) => within(screen.getByRole("region", { name }));

/** Katalog in-memory sederhana yang meniru catalog-service. */
function mockCatalog(initial: (typeof service)[]) {
  let items = [...initial];
  const requests: { method: string; body: unknown }[] = [];
  server.use(
    http.get(`${API}/catalog/categories`, () => ok(categories)),
    http.get(`${API}/catalog/services/mine`, ({ request }) => {
      const all = new URL(request.url).searchParams.get("includeInactive") === "true";
      const data = items.filter((item) => all || item.isActive);
      return HttpResponse.json({ data, error: null, meta: { count: data.length, requestId: "r-1" } });
    }),
    http.post(`${API}/catalog/services`, async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      requests.push({ method: "POST", body });
      const created = { ...service, ...body, id: "s-new", price: String(body.price) } as typeof service;
      items = [created, ...items];
      return ok(created, 201);
    }),
    http.patch(`${API}/catalog/services/:id`, async ({ request, params }) => {
      const body = (await request.json()) as Partial<typeof service>;
      requests.push({ method: "PATCH", body: { id: params.id, ...body } });
      items = items.map((item) => (item.id === params.id ? { ...item, ...body } : item));
      return ok(items.find((item) => item.id === params.id)!);
    }),
  );
  return requests;
}

describe("MyServices", () => {
  it("mengarahkan ke pendaftaran bila belum jadi provider", async () => {
    mockSession({ provider: false });
    mockCatalog([]);
    renderWithClient(<MyServices />);
    expect(await screen.findByText("Anda belum terdaftar sebagai provider")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tambah layanan" })).not.toBeInTheDocument();
  });

  it("menampilkan layanan dengan kategori induk dan harga rupiah", async () => {
    mockSession({ provider: true });
    mockCatalog([service]);
    renderWithClient(<MyServices />);

    const card = (await screen.findByText("Cuci AC Split")).closest("li") as HTMLElement;
    expect(within(card).getByText("Elektronik › Service AC")).toBeInTheDocument();
    expect(within(card).getByText(/Rp\s75\.000/)).toBeInTheDocument();
    // h1 halaman, h2 per bagian, lalu h3 per layanan, tanpa lompat level.
    expect(within(card).getByRole("heading", { level: 3, name: "Cuci AC Split" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Aktif (1)" })).toBeInTheDocument();
    expect(screen.queryByText("Nonaktif")).not.toBeInTheDocument();
  });

  it("menambah layanan dengan providerId dan harga number", async () => {
    mockSession({ provider: true });
    setVerification("VERIFIED");
    const requests = mockCatalog([]);
    renderWithClient(<MyServices />);

    fireEvent.click(await screen.findByRole("button", { name: "Tambah layanan" }));
    const dialog = await screen.findByRole("dialog", { name: "Tambah layanan" });
    fireEvent.change(within(dialog).getByRole("textbox", { name: /Judul layanan/ }), { target: { value: "Isi Freon AC" } });
    fireEvent.change(within(dialog).getByRole("textbox", { name: /Deskripsi/ }), {
      target: { value: "Isi freon R32 sampai tekanan normal." },
    });
    fireEvent.change(within(dialog).getByRole("combobox", { name: /Kategori/ }), { target: { value: "c-2" } });
    fireEvent.change(within(dialog).getByRole("textbox", { name: /Harga/ }), { target: { value: "200.000" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Simpan" }));

    expect(await screen.findByText("Isi Freon AC")).toBeInTheDocument();
    // Tombol pemicu di empty state sudah hilang: fokus pindah ke tombol "Tambah layanan" di header.
    await waitFor(() => expect(screen.getByRole("button", { name: "Tambah layanan" })).toHaveFocus());
    expect(requests).toEqual([
      {
        method: "POST",
        body: {
          title: "Isi Freon AC",
          description: "Isi freon R32 sampai tekanan normal.",
          categoryId: "c-2",
          priceType: "FIXED",
          providerId: "p-1",
          price: 200000,
        },
      },
    ]);
  });

  it("menonaktifkan setelah konfirmasi: kartu dan fokus pindah ke bagian Nonaktif", async () => {
    mockSession({ provider: true });
    const requests = mockCatalog([service]);
    const { queryClient } = renderWithClient(<MyServices />);
    const publicKey = providerServicesQueryOptions("p-1").queryKey;
    queryClient.setQueryData(publicKey, []);

    fireEvent.click(await screen.findByRole("button", { name: "Nonaktifkan" }));
    const dialog = await screen.findByRole("dialog", { name: "Nonaktifkan layanan?" });
    expect(dialog).toHaveTextContent("Pesanan yang sudah ada tidak ikut dibatalkan");
    const confirm = within(dialog).getByRole("button", { name: "Nonaktifkan" });
    fireEvent.click(confirm);
    fireEvent.click(confirm);

    expect(await screen.findByText("Layanan dinonaktifkan")).toBeInTheDocument();
    expect(section("Aktif (0)").getByText("Semua layanan Anda nonaktif")).toBeInTheDocument();
    const moved = section("Nonaktif (1)");
    expect(moved.getByText("Nonaktif")).toBeInTheDocument();
    await waitFor(() => expect(moved.getByRole("heading", { name: "Cuci AC Split" })).toHaveFocus());
    expect(requests).toEqual([{ method: "PATCH", body: { id: "s-1", isActive: false } }]);
    // Profil publik memakai daftar lain, yang ikut dimuat ulang.
    expect(queryClient.getQueryState(publicKey)?.isInvalidated).toBe(true);
  });

  it("mengaktifkan lagi sekali kirim, dan saat gagal kartu tidak pindah", async () => {
    mockSession({ provider: true });
    const requests = mockCatalog([service, inactive]);
    renderWithClient(<MyServices />);
    const activate = await screen.findByRole("button", { name: "Aktifkan lagi" });
    server.use(
      http.patch(`${API}/catalog/services/:id`, () => fail(500, "INTERNAL_ERROR", "Server sedang sibuk."), { once: true }),
    );

    activate.focus();
    fireEvent.click(activate);
    expect(await screen.findByText("Gagal mengaktifkan layanan")).toBeInTheDocument();
    expect(section("Nonaktif (1)").getByRole("heading", { name: "Les Bahasa" })).toBeInTheDocument();
    await waitFor(() => expect(activate).toBeEnabled());
    expect(activate).toHaveFocus();

    fireEvent.click(activate);
    fireEvent.click(activate);
    expect(await screen.findByText("Layanan diaktifkan lagi")).toBeInTheDocument();
    expect(section("Aktif (2)").getByRole("heading", { name: "Les Bahasa" })).toHaveFocus();
    expect(screen.queryByRole("region", { name: /^Nonaktif/ })).not.toBeInTheDocument();
    expect(requests).toEqual([{ method: "PATCH", body: { id: "s-2", isActive: true } }]);
  });

  it.each([
    ["PENDING", /sedang ditinjau admin/],
    ["REJECTED", /ditolak admin/],
  ])("%s: tambah layanan tidak bisa dipakai dan alasannya tertulis", async (status, reason) => {
    mockSession({ provider: true });
    setVerification(status);
    mockCatalog([]);
    renderWithClient(<MyServices />);

    expect(await screen.findByText("Belum ada layanan")).toBeInTheDocument();
    // Hanya satu: panel kosong tidak menawarkan tombol yang sama.
    const add = screen.getByRole("button", { name: "Tambah layanan" });
    expect(add).toHaveAttribute("aria-disabled", "true");
    expect(add).toHaveAccessibleDescription(reason);
    fireEvent.click(add);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("status gagal dimuat ulang: alasan dari data lama tidak ditampilkan", async () => {
    mockSession({ provider: true });
    mockCatalog([]);
    const { queryClient } = renderWithClient(<MyServices />);
    expect(screen.queryByText(/ditinjau admin/)).not.toBeInTheDocument();
    expect(await screen.findByText(/ditinjau admin/)).toBeInTheDocument();

    server.use(http.get(`${API}/provider/me`, () => fail(500, "INTERNAL_ERROR", "Server sedang sibuk.")));
    await queryClient.invalidateQueries({ queryKey: ["provider", "me"] });
    expect(await screen.findByText("Server sedang sibuk.")).toBeInTheDocument();
    expect(screen.queryByText(/ditinjau admin/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Tambah layanan" })).toBeDisabled();
  });

  it("403 saat menambah: isian tetap ada, lalu status terbaru ditampilkan", async () => {
    mockSession({ provider: true });
    setVerification("VERIFIED");
    mockCatalog([]);
    renderWithClient(<MyServices />);
    await screen.findByText("Belum ada layanan");
    fireEvent.click(screen.getAllByRole("button", { name: "Tambah layanan" })[1]!);
    const dialog = within(await screen.findByRole("dialog", { name: "Tambah layanan" }));
    setVerification("REJECTED");
    server.use(http.post(`${API}/catalog/services`, () => fail(403, "FORBIDDEN", "Provider harus terverifikasi")));
    fireEvent.change(dialog.getByRole("textbox", { name: /Judul/ }), { target: { value: "Isi Freon AC" } });
    fireEvent.change(dialog.getByRole("textbox", { name: /Deskripsi/ }), { target: { value: "Isi freon R32 lengkap." } });
    fireEvent.change(dialog.getByRole("combobox", { name: /Kategori/ }), { target: { value: "c-2" } });
    fireEvent.change(dialog.getByRole("textbox", { name: /Harga/ }), { target: { value: "200000" } });
    fireEvent.click(dialog.getByRole("button", { name: "Simpan" }));

    expect(await dialog.findByRole("alert")).toHaveTextContent("Provider harus terverifikasi");
    expect(dialog.getByRole("textbox", { name: /Judul/ })).toHaveValue("Isi Freon AC");
    expect(await screen.findByText(/ditolak admin/)).toBeInTheDocument();
    // Tombol pemicu di panel kosong sudah hilang: fokus ke tombol di atas, yang membacakan alasannya.
    fireEvent.click(dialog.getByRole("button", { name: "Batal" }));
    expect(screen.getByRole("button", { name: "Tambah layanan" })).toHaveFocus();
  });

  it("mengembalikan fokus ke tombol pemicu di empty state saat tambah dibatalkan", async () => {
    mockSession({ provider: true });
    setVerification("VERIFIED");
    mockCatalog([]);
    renderWithClient(<MyServices />);

    await screen.findByText("Belum ada layanan");
    const [, emptyStateButton] = screen.getAllByRole("button", { name: "Tambah layanan" });
    if (!emptyStateButton) throw new Error("tombol empty state tidak ada");
    emptyStateButton.focus();
    fireEvent.click(emptyStateButton);
    const dialog = await screen.findByRole("dialog", { name: "Tambah layanan" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Batal" }));

    expect(emptyStateButton).toHaveFocus();
  });

  it("menampilkan error simpan di dalam modal, bukan lewat toast", async () => {
    mockSession({ provider: true });
    mockCatalog([service]);
    server.use(http.patch(`${API}/catalog/services/:id`, () => fail(500, "INTERNAL_ERROR", "Server sedang sibuk.")));
    renderWithClient(<MyServices />);

    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit layanan" });
    fireEvent.change(within(dialog).getByRole("textbox", { name: /Judul layanan/ }), { target: { value: "Cuci AC" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Simpan" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Gagal menyimpan layanan. Server sedang sibuk.");
    expect(dialog).toHaveAttribute("open");
    // Tidak ada toast error yang tertutup backdrop.
    expect(screen.getAllByText(/Server sedang sibuk/)).toHaveLength(1);

    // Pesan lama tidak terbawa saat modal dibuka lagi.
    fireEvent.click(within(dialog).getByRole("button", { name: "Batal" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    const reopened = await screen.findByRole("dialog", { name: "Edit layanan" });
    expect(within(reopened).queryByRole("alert")).not.toBeInTheDocument();
  });

  it("menampilkan error nonaktifkan di dalam modal konfirmasi", async () => {
    mockSession({ provider: true });
    mockCatalog([service]);
    server.use(http.patch(`${API}/catalog/services/:id`, () => fail(500, "INTERNAL_ERROR", "Server sedang sibuk.")));
    renderWithClient(<MyServices />);

    fireEvent.click(await screen.findByRole("button", { name: "Nonaktifkan" }));
    const dialog = await screen.findByRole("dialog", { name: "Nonaktifkan layanan?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Nonaktifkan" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Gagal menonaktifkan layanan. Server sedang sibuk.");
    expect(dialog).toHaveAttribute("open");
    expect(section("Aktif (1)").getByRole("heading", { name: "Cuci AC Split" })).toBeInTheDocument();
  });
});
