import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { API, mockSession, ok, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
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
  });
});
