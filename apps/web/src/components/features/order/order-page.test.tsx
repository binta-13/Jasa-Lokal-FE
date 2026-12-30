import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
// Boundary yang sama dengan yang dipasang App Router di segmen yang punya not-found.tsx.
import { HTTPAccessFallbackBoundary } from "next/dist/client/components/http-access-fallback/error-boundary";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ServiceNotFound from "@/app/(public)/layanan/[id]/not-found";
import {
  API,
  fail,
  mockSession,
  ok,
  providerProfile,
  renderWithClient,
} from "@/components/features/dashboard/dashboard-test-utils";
import { SessionGate } from "@/components/features/dashboard/session-gate";
import { redirectToLogin } from "@/lib/api/auth-redirect";
import { formatDateTime } from "@/lib/utils/format";
import { server } from "@/mocks/server";

import { OrderPage } from "./order-page";

vi.mock("@/lib/api/auth-redirect", () => ({ redirectToLogin: vi.fn() }));

const ID = "55555555-0000-4000-8000-000000000001";
const PROVIDER_ID = "33333333-0000-4000-8000-000000000001";
// Waktu lokal test runner (zona apa pun): 22 Des 2026 10:00:30.
const NOW = new Date(2026, 11, 22, 10, 0, 30);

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

const createdOrder = {
  orderId: "77777777-0000-4000-8000-000000000001",
  customerId: "u-1",
  providerId: PROVIDER_ID,
  serviceId: ID,
  serviceTitle: "Bersih Kamar Mandi",
  totalPrice: 50000,
  currency: "IDR",
  status: "PENDING_PAYMENT",
  scheduledAt: new Date(2026, 11, 23, 10, 0).toISOString(),
  address: "Jl. Merdeka No. 1, Bandung",
  notes: "Lantai 2",
  createdAt: "2026-12-22T03:00:00.000Z",
  updatedAt: "2026-12-22T03:00:00.000Z",
};

const created = (data: unknown = createdOrder) => HttpResponse.json({ data, error: null, meta: {} }, { status: 201 });

/** Layanan dan provider publik; mengembalikan jumlah request detail layanan. */
function mockCatalog(service: () => Response = () => ok(serviceFixture)) {
  const calls = { service: 0 };
  server.use(
    http.get(`${API}/catalog/services/:id`, () => {
      calls.service += 1;
      return service();
    }),
    http.get(`${API}/provider/${PROVIDER_ID}`, () => ok(providerFixture)),
  );
  return calls;
}

/** POST order; mengembalikan body yang diterima. */
function mockCreateOrder(respond: () => Response = () => created()) {
  const bodies: unknown[] = [];
  server.use(
    http.post(`${API}/order/orders`, async ({ request }) => {
      bodies.push(await request.json());
      return respond();
    }),
  );
  return bodies;
}

const renderPage = () =>
  renderWithClient(
    <HTTPAccessFallbackBoundary notFound={<ServiceNotFound />}>
      <SessionGate>
        <OrderPage id={ID} />
      </SessionGate>
    </HTTPAccessFallbackBoundary>,
  );

const scheduleInput = () => screen.getByLabelText(/^Tanggal dan jam/);
const addressInput = () => screen.getByRole("textbox", { name: /^Alamat lengkap/ });
const notesInput = () => screen.getByRole("textbox", { name: /^Catatan untuk penyedia/ });
const submitButton = () => screen.getByRole("button", { name: "Kirim pesanan" });

async function renderForm(service: object = {}) {
  mockSession({ provider: false });
  const calls = mockCatalog(() => ok({ ...serviceFixture, ...service }));
  renderPage();
  await screen.findByRole("button", { name: "Kirim pesanan" });
  return calls;
}

function fill({ scheduledAt = "2026-12-23T10:00", address = "  Jl. Merdeka No. 1, Bandung  ", notes = "" } = {}) {
  fireEvent.change(scheduleInput(), { target: { value: scheduledAt } });
  fireEvent.change(addressInput(), { target: { value: address } });
  if (notes) fireEvent.change(notesInput(), { target: { value: notes } });
}

const errorBody = (status: number, code: string) => () => fail(status, code, "pesan teknis dari BE");

/** Alert blocking di form. Region toast juga ber-role alert, jadi dicari lewat pesannya. */
async function findBlockingAlert(message: string): Promise<HTMLElement> {
  const text = await screen.findByText(message);
  const alert = text.closest<HTMLElement>("[role=alert]");
  if (!alert) throw new Error("alert tidak ditemukan");
  return alert;
}

describe("OrderPage", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.mocked(redirectToLogin).mockClear();
  });

  it("menampilkan ringkasan layanan tanpa menjanjikan total", async () => {
    await renderForm();

    const summary = screen.getByRole("region", { name: "Bersih Kamar Mandi" });
    expect(within(summary).getByText("Rp 50.000", { exact: false })).toHaveTextContent("Rp 50.000 / jam");
    expect(within(summary).getByText("Total akhir dihitung sistem saat pesanan dibuat.")).toBeInTheDocument();
    expect(await within(summary).findByText("Penyedia: Bersih Jaya")).toBeInTheDocument();
    expect(scheduleInput()).toHaveAttribute("min", "2026-12-22T10:01");
    expect(scheduleInput()).toHaveAccessibleDescription(/^Waktu setempat \(.+\)\.$/);
  });

  it("struk mengikuti isian jadwal, dan kosong selama jadwal belum dipilih", async () => {
    await renderForm();
    const summary = screen.getByRole("region", { name: "Bersih Kamar Mandi" });
    const box = () => summary.querySelector("[aria-hidden=true]");
    expect(within(summary).getByText("Pilih tanggal dan jam")).toBeInTheDocument();
    expect(box()).toHaveTextContent("Hari?Bulan");

    fireEvent.change(scheduleInput(), { target: { value: "2027-01-04T09:05" } });
    expect(box()).toHaveTextContent("Senin4Jan");
    expect(within(summary).getByText("Pukul 09.05")).toBeInTheDocument();
    expect(within(summary).getByText(formatDateTime(new Date(2027, 0, 4, 9, 5).toISOString()))).toHaveClass("sr-only");
    expect(within(summary).queryByText("Pilih tanggal dan jam")).not.toBeInTheDocument();

    fireEvent.change(scheduleInput(), { target: { value: "" } });
    expect(within(summary).getByText("Pilih tanggal dan jam")).toBeInTheDocument();
  });

  it("layanan harga tetap: tanpa keterangan per jam, total tetap dihitung sistem", async () => {
    await renderForm({ priceType: "FIXED" });
    const summary = screen.getByRole("region", { name: "Bersih Kamar Mandi" });
    expect(within(summary).getByText("Harga tetap")).toBeInTheDocument();
    expect(within(summary).getByText("Rp 50.000")).toBeInTheDocument();
    expect(summary).not.toHaveTextContent("/ jam");
    expect(within(summary).getByText("Total akhir dihitung sistem saat pesanan dibuat.")).toBeInTheDocument();
  });

  it("menampilkan error inline dan fokus ke field pertama tanpa mengirim", async () => {
    await renderForm();
    const bodies = mockCreateOrder();

    fireEvent.click(submitButton());

    expect(await screen.findByText("Pilih tanggal dan jam layanan.")).toBeInTheDocument();
    expect(screen.getByText("Alamat minimal 5 karakter.")).toBeInTheDocument();
    expect(scheduleInput()).toHaveAttribute("aria-invalid", "true");
    await waitFor(() => expect(scheduleInput()).toHaveFocus());

    fireEvent.change(scheduleInput(), { target: { value: "2026-12-21T10:00" } });
    fireEvent.click(submitButton());
    expect(await screen.findByText("Jadwal harus setelah waktu sekarang. Pilih tanggal dan jam lain.")).toBeInTheDocument();
    expect(bodies).toHaveLength(0);
  });

  it("menghitung catatan setelah trim dan menolak lebih dari 1000 karakter", async () => {
    await renderForm();
    expect(notesInput()).toHaveAccessibleDescription("0/1000");
    expect(notesInput()).not.toHaveAttribute("maxlength");

    fireEvent.change(notesInput(), { target: { value: "  Lantai 2  " } });
    expect(notesInput()).toHaveAccessibleDescription("8/1000");

    fireEvent.change(notesInput(), { target: { value: "a".repeat(1001) } });
    fireEvent.blur(notesInput());
    expect(await screen.findByText("Catatan maksimal 1000 karakter.")).toBeInTheDocument();
  });

  it("mengirim ISO UTC, nilai ter-trim, tanpa harga, lalu menampilkan layar sukses", async () => {
    await renderForm();
    const bodies = mockCreateOrder();

    fill({ notes: "  Lantai 2  " });
    fireEvent.click(submitButton());

    const heading = await screen.findByRole("heading", { level: 2, name: "Pesanan berhasil dibuat" });
    expect(bodies).toEqual([
      {
        providerId: PROVIDER_ID,
        serviceId: ID,
        scheduledAt: new Date(2026, 11, 23, 10, 0).toISOString(),
        address: "Jl. Merdeka No. 1, Bandung",
        notes: "Lantai 2",
      },
    ]);
    expect(JSON.stringify(bodies[0])).toMatch(/"scheduledAt":"[^"]+Z"/);

    await waitFor(() => expect(heading).toHaveFocus());
    expect(screen.getByText(createdOrder.orderId)).toBeInTheDocument();
    expect(screen.getByText(formatDateTime(createdOrder.scheduledAt))).toBeInTheDocument();
    expect(screen.getByText("Rp 50.000")).toBeInTheDocument();
    expect(screen.getByText("Menunggu pembayaran")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ke dashboard" })).toHaveAttribute("href", "/dashboard");
    expect(screen.getByRole("link", { name: "Lihat layanan lain" })).toHaveAttribute("href", "/cari");
    expect(screen.getByRole("link", { name: "Lihat pesanan saya" })).toHaveAttribute("href", "/dashboard/pesanan");
    expect(screen.queryByRole("button", { name: "Kirim pesanan" })).not.toBeInTheDocument();
  });

  it("layar sukses memakai nilai dari respons BE, bukan isian form", async () => {
    await renderForm();
    const scheduledAt = new Date(2026, 11, 24, 13, 0).toISOString();
    mockCreateOrder(() =>
      created({ ...createdOrder, address: "Alamat dari BE", notes: "Catatan dari BE", totalPrice: 65000, scheduledAt }),
    );
    fill({ notes: "Lantai 2" });
    fireEvent.click(submitButton());

    expect(await screen.findByText("Alamat dari BE")).toBeInTheDocument();
    expect(screen.getByText("Catatan dari BE")).toBeInTheDocument();
    expect(screen.getByText("Rp 65.000")).toBeInTheDocument();
    expect(screen.getByText(formatDateTime(scheduledAt))).toBeInTheDocument();
    expect(screen.queryByText(/Jl. Merdeka/)).not.toBeInTheDocument();
    expect(screen.queryByText("Lantai 2")).not.toBeInTheDocument();
  });

  it("tidak mengirim key notes bila catatan kosong", async () => {
    await renderForm();
    const bodies = mockCreateOrder();
    fill({ notes: "   " });
    fireEvent.click(submitButton());
    await screen.findByText("Pesanan berhasil dibuat");
    expect(bodies[0]).not.toHaveProperty("notes");
  });

  it("submit ganda di tick yang sama dan klik ganda hanya mengirim satu request", async () => {
    await renderForm();
    const bodies = mockCreateOrder();
    fill();

    const form = submitButton().closest("form") as HTMLFormElement;
    fireEvent.submit(form);
    fireEvent.submit(form);
    fireEvent.click(submitButton());
    fireEvent.click(submitButton());

    await screen.findByText("Pesanan berhasil dibuat");
    expect(bodies).toHaveLength(1);
  });

  it("INVALID_SCHEDULE tampil di field jadwal dengan fokus, tanpa toast", async () => {
    await renderForm();
    mockCreateOrder(errorBody(400, "INVALID_SCHEDULE"));
    fill();
    fireEvent.click(submitButton());

    expect(await screen.findByText("Jadwal harus di masa depan. Pilih tanggal dan jam lain.")).toBeInTheDocument();
    await waitFor(() => expect(scheduleInput()).toHaveFocus());
    expect(scheduleInput()).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByText("Gagal membuat pesanan")).not.toBeInTheDocument();
  });

  it("PROVIDER_MISMATCH memblokir kirim sampai data layanan dimuat ulang", async () => {
    const calls = await renderForm();
    const bodies = mockCreateOrder(errorBody(400, "PROVIDER_MISMATCH"));
    fill();
    fireEvent.click(submitButton());

    const alert = await findBlockingAlert("Data layanan sudah berubah. Muat ulang halaman lalu coba lagi.");
    await waitFor(() => expect(alert).toHaveFocus());
    expect(submitButton()).toBeDisabled();
    expect(screen.queryByText("Gagal membuat pesanan")).not.toBeInTheDocument();

    const before = calls.service;
    fireEvent.click(within(alert).getByRole("button", { name: "Muat ulang data layanan" }));
    await waitFor(() => expect(alert).not.toBeInTheDocument());
    expect(calls.service).toBe(before + 1);
    expect(submitButton()).toBeEnabled();

    // Setelah dimuat ulang, kirim lagi diperbolehkan.
    fireEvent.click(submitButton());
    await waitFor(() => expect(bodies).toHaveLength(2));
  });

  it("SERVICE_INACTIVE menampilkan alert dengan tautan cari, tanpa toast", async () => {
    await renderForm();
    mockCreateOrder(errorBody(409, "SERVICE_INACTIVE"));
    fill();
    fireEvent.click(submitButton());

    const alert = await findBlockingAlert("Layanan ini sedang tidak tersedia untuk dipesan.");
    expect(within(alert).getByRole("link", { name: "Cari layanan lain" })).toHaveAttribute("href", "/cari");
    expect(submitButton()).toBeDisabled();
    expect(screen.queryByText("Gagal membuat pesanan")).not.toBeInTheDocument();
  });

  it("respons sukses yang rusak memblokir kirim ulang tanpa aksi", async () => {
    await renderForm();
    mockCreateOrder(() => created({ status: "PENDING_PAYMENT" }));
    fill();
    fireEvent.click(submitButton());

    const alert = await findBlockingAlert("Pesanan mungkin sudah dibuat. Periksa dulu sebelum mengirim ulang.");
    expect(within(alert).queryByRole("button")).not.toBeInTheDocument();
    expect(within(alert).queryByRole("link")).not.toBeInTheDocument();
    expect(submitButton()).toBeDisabled();
  });

  it.each([
    ["server error", errorBody(500, "INTERNAL_ERROR"), "Pesanan belum terkirim. Coba lagi beberapa saat lagi."],
    ["jaringan putus", () => HttpResponse.error(), "Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi."],
  ])("%s: toast dengan pesan FE, isian tetap, dan boleh kirim lagi", async (_label, failure, message) => {
    await renderForm();
    let attempt = 0;
    const bodies = mockCreateOrder(() => (++attempt === 1 ? failure() : created()));
    fill({ notes: "Lantai 2" });
    fireEvent.click(submitButton());

    expect(await screen.findByText("Gagal membuat pesanan")).toBeInTheDocument();
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(screen.queryByText("pesan teknis dari BE")).not.toBeInTheDocument();
    expect(addressInput()).toHaveValue("  Jl. Merdeka No. 1, Bandung  ");
    expect(notesInput()).toHaveValue("Lantai 2");

    fireEvent.click(submitButton());
    await screen.findByText("Pesanan berhasil dibuat");
    expect(bodies).toHaveLength(2);
  });

  it("401 saat kirim ditangani client (redirect) tanpa toast", async () => {
    await renderForm();
    mockCreateOrder(errorBody(401, "UNAUTHENTICATED"));
    server.use(http.post(`${API}/auth/refresh`, () => fail(401, "INVALID_REFRESH_TOKEN", "Refresh token tidak valid")));
    fill();
    fireEvent.click(submitButton());

    await waitFor(() => expect(redirectToLogin).toHaveBeenCalled());
    expect(screen.queryByText("Gagal membuat pesanan")).not.toBeInTheDocument();
    expect(submitButton()).toBeEnabled();
  });

  it("layanan milik sendiri menampilkan info tanpa form", async () => {
    mockSession({ provider: true });
    server.use(http.get(`${API}/provider/me`, () => ok({ ...providerProfile, id: PROVIDER_ID })));
    mockCatalog();
    renderPage();

    expect(
      await screen.findByRole("heading", { level: 2, name: "Ini layanan Anda sendiri, jadi tidak bisa dipesan." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Kelola layanan saya" })).toHaveAttribute("href", "/dashboard/layanan");
    expect(screen.queryByRole("button", { name: "Kirim pesanan" })).not.toBeInTheDocument();
  });

  it("provider lain tetap bisa memesan, dan form tampil bila /provider/me gagal", async () => {
    mockSession({ provider: true });
    server.use(http.get(`${API}/provider/me`, () => fail(500, "INTERNAL_ERROR", "Gagal")));
    mockCatalog();
    renderPage();
    expect(await screen.findByRole("button", { name: "Kirim pesanan" })).toBeInTheDocument();
  });

  it("belum login: redirect ke login tanpa memuat form atau mengirim order", async () => {
    const paths: string[] = [];
    server.events.on("request:start", ({ request }) => {
      paths.push(new URL(request.url).pathname);
    });
    server.use(
      http.get(`${API}/auth/me`, () => fail(401, "UNAUTHENTICATED", "Token tidak valid")),
      http.post(`${API}/auth/refresh`, () => fail(401, "INVALID_REFRESH_TOKEN", "Refresh token tidak valid")),
    );
    mockCatalog();
    mockCreateOrder();

    try {
      renderPage();
      expect(await screen.findByText(/Sesi berakhir/)).toBeInTheDocument();
      expect(redirectToLogin).toHaveBeenCalled();
      expect(screen.queryByRole("button", { name: "Kirim pesanan" })).not.toBeInTheDocument();
      expect(paths).toEqual(["/api/v1/auth/me", "/api/v1/auth/refresh"]);
    } finally {
      server.events.removeAllListeners();
    }
  });

  it("layanan tidak ditemukan memakai halaman not-found", async () => {
    mockSession({ provider: false });
    mockCatalog(() => fail(404, "NOT_FOUND", "Layanan tidak ditemukan"));
    renderPage();
    expect(await screen.findByRole("heading", { level: 1, name: "Layanan tidak ditemukan" })).toBeInTheDocument();
  });

  it("layanan gagal dimuat menampilkan ErrorState dengan coba lagi", async () => {
    mockSession({ provider: false });
    mockCatalog(() => fail(500, "INTERNAL_ERROR", "Server sedang bermasalah."));
    renderPage();
    // serviceQueryOptions mencoba ulang sekali sebelum error tampil.
    expect(await screen.findByText("Server sedang bermasalah.", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Coba lagi" })).toBeInTheDocument();
  });
});
