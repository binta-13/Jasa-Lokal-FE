import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { API, fail, mockSession, ok, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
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

/** Katalog in-memory sederhana yang meniru catalog-service. */
function mockCatalog(initial: (typeof service)[]) {
  let items = [...initial];
  const requests: { method: string; body: unknown }[] = [];
  server.use(
    http.get(`${API}/catalog/categories`, () => ok(categories)),
    http.get(`${API}/catalog/services`, ({ request }) => {
      const providerId = new URL(request.url).searchParams.get("providerId");
      const data = items.filter((item) => item.providerId === providerId);
      return HttpResponse.json({ data, error: null, meta: { count: data.length } });
    }),
    http.post(`${API}/catalog/services`, async ({ request }) => {
      const body = (await request.json()) as Record<string, unknown>;
      requests.push({ method: "POST", body });
      const created = { ...service, ...body, id: "s-new", price: String(body.price) } as typeof service;
      items = [created, ...items];
      return ok(created, 201);
    }),
    http.delete(`${API}/catalog/services/:id`, ({ params }) => {
      requests.push({ method: "DELETE", body: params.id });
      items = items.filter((item) => item.id !== params.id);
      return new HttpResponse(null, { status: 204 });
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
    // h1 halaman lalu h2 per layanan, tanpa lompat level.
    expect(within(card).getByRole("heading", { level: 2, name: "Cuci AC Split" })).toBeInTheDocument();
  });

  it("menambah layanan dengan providerId dan harga number", async () => {
    mockSession({ provider: true });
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

  it("menghapus layanan setelah konfirmasi", async () => {
    mockSession({ provider: true });
    const requests = mockCatalog([service]);
    renderWithClient(<MyServices />);

    fireEvent.click(await screen.findByRole("button", { name: "Hapus" }));
    const dialog = await screen.findByRole("dialog", { name: "Hapus layanan?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Hapus" }));

    expect(await screen.findByText("Belum ada layanan")).toBeInTheDocument();
    await waitFor(() => expect(requests).toEqual([{ method: "DELETE", body: "s-1" }]));
    // Kartu (dan tombol Hapus pemicunya) sudah hilang: fokus ke "Tambah layanan" di header.
    const [headerButton] = screen.getAllByRole("button", { name: "Tambah layanan" });
    expect(headerButton).toHaveFocus();
  });

  it("mengembalikan fokus ke tombol pemicu di empty state saat tambah dibatalkan", async () => {
    mockSession({ provider: true });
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

  it("menampilkan error hapus di dalam modal konfirmasi", async () => {
    mockSession({ provider: true });
    mockCatalog([service]);
    server.use(http.delete(`${API}/catalog/services/:id`, () => fail(500, "INTERNAL_ERROR", "Server sedang sibuk.")));
    renderWithClient(<MyServices />);

    fireEvent.click(await screen.findByRole("button", { name: "Hapus" }));
    const dialog = await screen.findByRole("dialog", { name: "Hapus layanan?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Hapus" }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Gagal menghapus layanan. Server sedang sibuk.");
    expect(dialog).toHaveAttribute("open");
  });
});
