import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";

import { server } from "@/mocks/server";

import { DashboardOverview } from "./dashboard-overview";
import { API, fail, mockSession, ok, providerProfile, renderWithClient } from "./dashboard-test-utils";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }), usePathname: () => "/dashboard" }));

const order = (id: string, status: string, day = 23) => ({
  orderId: id,
  providerId: "p-1",
  serviceId: "s-1",
  serviceTitle: `Layanan ${id}`,
  totalPrice: 50000,
  currency: "IDR",
  status,
  scheduledAt: `2026-12-${day}T03:00:00.000Z`,
  address: "Jl. Merdeka No. 1",
  notes: null,
  createdAt: "2026-12-22T03:00:00.000Z",
});

/** BE tiruan. `respond` mengganti respons transisi, `listFails` menggagalkan daftar. */
function setup(items: ReturnType<typeof order>[], { total = items.length, verificationStatus = "VERIFIED", listFails = false } = {}) {
  mockSession({ provider: true });
  const be = { items, listFails, events: [] as unknown[], respond: undefined as (() => Response) | undefined };
  server.use(
    http.get(`${API}/provider/me`, () => ok({ ...providerProfile, verificationStatus })),
    http.get(`${API}/catalog/services`, () => HttpResponse.json({ data: [], error: null, meta: { count: 0 } })),
    http.get(`${API}/order/orders`, () =>
      be.listFails
        ? fail(503, "UPSTREAM_UNAVAILABLE", "Service sedang tidak tersedia")
        : HttpResponse.json({ data: be.items, error: null, meta: { total, page: 1, pageSize: 20 } }),
    ),
    http.post<{ id: string }, { event: string }>(`${API}/order/orders/:id/transitions`, async ({ request, params }) => {
      const { event } = await request.json();
      be.events.push([params.id, event]);
      if (be.respond) return be.respond();
      const status = event === "ACCEPT" ? "ACCEPTED" : "REJECTED";
      be.items = be.items.map((item) => (item.orderId === params.id ? { ...item, status } : item));
      return ok(be.items.find((item) => item.orderId === params.id)!);
    }),
  );
  const { queryClient } = renderWithClient(<DashboardOverview />);
  return { be, reload: () => act(() => queryClient.invalidateQueries({ queryKey: ["order"] })) };
}

const board = (name: string) => screen.findByRole("heading", { level: 1, name }, { timeout: 3000 });
const waiting = () => within(screen.getByRole("region", { name: "Menunggu jawaban Anda" }));
const schedule = () => within(screen.getByRole("region", { name: "Jadwal Anda" }));
const sectionTitle = () => screen.getByRole("heading", { level: 2, name: "Menunggu jawaban Anda" });
const button = (label: string, id: string) => waiting().getByRole("button", { name: new RegExp(`^${label} pesanan Layanan ${id},`) });
const titles = (region: ReturnType<typeof within>) => region.queryAllByRole("heading", { level: 3 }).map((h: HTMLElement) => h.textContent);

describe("ProviderOrders: angka dan jadwal", () => {
  it("data lengkap: jumlah disebut, keduanya urut dari jadwal terdekat", async () => {
    setup([order("a", "PAID", 25), order("b", "ACCEPTED", 28), order("c", "PAID", 24), order("d", "IN_PROGRESS", 23), order("e", "REVIEWED")]);
    await board("2 pesanan menunggu jawaban Anda");
    expect(within(screen.getByRole("region", { name: "Provider" })).getByText("Budi Teknik")).toBeInTheDocument();
    expect(titles(waiting())).toEqual(["Layanan c", "Layanan a"]);
    expect(titles(schedule())).toEqual(["Layanan d", "Layanan b"]);
    expect(schedule().queryByText(/Disusun dari/)).not.toBeInTheDocument();
  });

  it("data lengkap tanpa yang menunggu", async () => {
    setup([order("a", "COMPLETED")]);
    await board("Semua pesanan sudah dijawab");
    expect(waiting().getByText(/Tidak ada pesanan yang menunggu/)).toBeInTheDocument();
    expect(schedule().getByText("Belum ada pekerjaan di jadwal.")).toBeInTheDocument();
  });

  it("data sebagian: tanpa jumlah, dengan catatan asal data", async () => {
    setup([order("a", "PAID"), order("b", "ACCEPTED")], { total: 45 });
    await board("Ada pesanan yang menunggu jawaban Anda");
    expect(schedule().getByText("Disusun dari 2 pesanan terbaru dari total 45.")).toBeInTheDocument();
  });

  it("data sebagian tanpa yang menunggu: tidak mengklaim semuanya sudah dijawab", async () => {
    setup([order("a", "COMPLETED")], { total: 45 });
    await board("Tidak ada yang menunggu di 1 pesanan terbaru");
    expect(waiting().getByRole("link", { name: "Lihat pesanan yang lebih lama" })).toHaveAttribute("href", "/dashboard/pesanan-masuk?page=2");
    expect(schedule().getByText("Tidak ada jadwal di 1 pesanan terbaru.")).toBeInTheDocument();
  });

  it("gagal dimuat: tanpa klaim, Coba lagi memuat ulang dan memindahkan fokus", async () => {
    const { be } = setup([order("a", "PAID")], { listFails: true });
    expect(await screen.findByText("Service sedang tidak tersedia", undefined, { timeout: 3000 })).toBeInTheDocument();
    await board("Budi Teknik");
    expect(waiting().queryByText(/Tidak ada/)).not.toBeInTheDocument();

    be.listFails = false;
    const retry = waiting().getByRole("button", { name: "Coba lagi" });
    retry.focus();
    fireEvent.click(retry);
    await board("1 pesanan menunggu jawaban Anda");
    await waitFor(() => expect(sectionTitle()).toHaveFocus());
  });

  it("muat ulang gagal: kartu tetap ada, jumlah ditarik", async () => {
    const { be, reload } = setup([order("a", "PAID")]);
    await board("1 pesanan menunggu jawaban Anda");
    be.listFails = true;
    await reload();
    await board("Budi Teknik");
    expect(titles(waiting())).toEqual(["Layanan a"]);
    expect(screen.getByText(/Gagal memuat pesanan terbaru/)).toBeInTheDocument();
  });

  it("PENDING dengan pesanan berjalan tetap melihat pesanannya", async () => {
    setup([order("a", "PAID")], { verificationStatus: "PENDING" });
    expect(await screen.findByRole("region", { name: "Menunggu jawaban Anda" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Lapak Anda sedang ditinjau" })).toBeInTheDocument();
  });
});

describe("ProviderOrders: aksi", () => {
  it("Terima: sekali kirim, pindah ke jadwal, fokus ke judul bagian", async () => {
    const { be } = setup([order("a", "PAID"), order("b", "PAID", 24)]);
    await board("2 pesanan menunggu jawaban Anda");
    button("Terima", "a").focus();
    fireEvent.click(button("Terima", "a"));
    fireEvent.click(button("Terima", "a"));
    expect(await screen.findByText("Pesanan diterima")).toBeInTheDocument();
    await waitFor(() => expect(titles(waiting())).toEqual(["Layanan b"]));
    expect(titles(schedule())).toEqual(["Layanan a"]);
    expect(sectionTitle()).toHaveFocus();
    expect(be.events).toEqual([["a", "ACCEPT"]]);
    await board("1 pesanan menunggu jawaban Anda");
  });

  it("Terima gagal: kartu tetap ada dan fokus ke judul kartu", async () => {
    const { be } = setup([order("a", "PAID")]);
    await board("1 pesanan menunggu jawaban Anda");
    be.respond = () => fail(500, "INTERNAL_ERROR", "Pesan BE");
    button("Terima", "a").focus();
    fireEvent.click(button("Terima", "a"));
    expect(await screen.findByText("Aksi gagal")).toBeInTheDocument();
    expect(waiting().getByRole("heading", { level: 3 })).toHaveFocus();
  });

  it("Tolak: gagal tampil di dialog, batal mengembalikan fokus, berhasil melepas kartu", async () => {
    const { be } = setup([order("a", "PAID")]);
    await board("1 pesanan menunggu jawaban Anda");
    button("Tolak", "a").focus();
    fireEvent.click(button("Tolak", "a"));
    const dialog = screen.getByRole("dialog", { name: "Tolak pesanan?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Kembali" }));
    expect(button("Tolak", "a")).toHaveFocus();
    expect(be.events).toEqual([]);

    be.respond = () => fail(500, "INTERNAL_ERROR", "Pesan BE");
    fireEvent.click(button("Tolak", "a"));
    fireEvent.click(within(dialog).getByRole("button", { name: "Tolak pesanan" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Aksi belum berhasil");

    be.respond = undefined;
    fireEvent.click(within(dialog).getByRole("button", { name: "Tolak pesanan" }));
    await board("Semua pesanan sudah dijawab");
    expect(titles(waiting())).toEqual([]);
    expect(sectionTitle()).toHaveFocus();
  });

  it("status berubah saat dialog terbuka, atau 409: toast tampil dan fokus ke judul bagian", async () => {
    const { be, reload } = setup([order("a", "PAID"), order("b", "PAID")]);
    await board("2 pesanan menunggu jawaban Anda");
    fireEvent.click(button("Tolak", "a"));
    be.items = [order("a", "CANCELLED"), order("b", "PAID")];
    await reload();
    expect(await screen.findByText("Status pesanan sudah berubah")).toBeInTheDocument();
    await waitFor(() => expect(titles(waiting())).toEqual(["Layanan b"]));
    expect(sectionTitle()).toHaveFocus();

    be.respond = () => fail(409, "CONFLICT", "Pesan BE");
    be.items = [order("a", "CANCELLED"), order("b", "CANCELLED")];
    fireEvent.click(button("Terima", "b"));
    await waitFor(() => expect(titles(waiting())).toEqual([]));
    expect(sectionTitle()).toHaveFocus();
  });

  it("pesanan hilang dari data saat dialog terbuka: dialog bertahan sampai ditutup", async () => {
    const { be, reload } = setup([order("a", "PAID"), order("b", "COMPLETED")]);
    await board("1 pesanan menunggu jawaban Anda");
    button("Tolak", "a").focus();
    fireEvent.click(button("Tolak", "a"));
    be.items = [order("b", "COMPLETED")];
    await reload();
    const dialog = screen.getByRole("dialog", { name: "Tolak pesanan?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Kembali" }));
    await waitFor(() => expect(titles(waiting())).toEqual([]));
    expect(sectionTitle()).toHaveFocus();
  });
});
