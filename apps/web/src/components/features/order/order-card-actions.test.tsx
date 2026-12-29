import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";

import { API, fail, ok, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import { redirectToLogin } from "@/lib/api/auth-redirect";
import { ORDER_STATUSES, TRANSITION_TIMEOUT_MS, type OrderRole, type OrderStatus } from "@/lib/api/order";
import { server } from "@/mocks/server";

import { OrderList } from "./order-list";

vi.mock("@/lib/api/auth-redirect", () => ({ redirectToLogin: vi.fn() }));
// Zona eksplisit agar hasil tidak bergantung pada zona mesin yang menjalankan tes.
vi.mock("@/lib/utils/format", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/utils/format")>();
  return { ...actual, formatDateTime: (iso: string, zone = "Asia/Jakarta") => actual.formatDateTime(iso, zone) };
});

const WHEN = "Rabu, 23 Desember 2026 pukul 10.00 WIB";
const NEXT: Record<string, OrderStatus> = {
  ACCEPT: "ACCEPTED",
  REJECT: "REJECTED",
  START: "IN_PROGRESS",
  COMPLETE: "COMPLETED",
  CANCEL: "CANCELLED",
};

afterEach(() => {
  vi.useRealTimers();
  vi.mocked(redirectToLogin).mockClear();
});

/** BE tiruan yang menyimpan status; pesanan ke-n bernama "Layanan n". */
async function setup(as: OrderRole, ...statuses: OrderStatus[]) {
  const orders = statuses.map((status, index) => ({
    orderId: `o-${index + 1}`,
    providerId: "p-1",
    serviceId: "s-1",
    serviceTitle: `Layanan ${index + 1}`,
    totalPrice: 50000,
    currency: "IDR",
    status,
    scheduledAt: "2026-12-23T03:00:00.000Z",
    address: "Jl. Merdeka No. 1",
    notes: null,
    createdAt: "2026-12-22T03:00:00.000Z",
  }));
  const requests: { id: unknown; body: unknown }[] = [];
  /** Respons pengganti untuk transisi berikutnya; undefined = sukses. */
  const be: { respond?: () => Response | Promise<Response> } = {};
  server.use(
    http.get(`${API}/order/orders`, () =>
      HttpResponse.json({ data: orders, error: null, meta: { total: orders.length, page: 1, pageSize: 20 } }),
    ),
    http.post<{ id: string }, { event: string }>(`${API}/order/orders/:id/transitions`, async ({ request, params }) => {
      const body = await request.json();
      requests.push({ id: params.id, body });
      if (be.respond) return be.respond();
      const order = orders.find((item) => item.orderId === params.id)!;
      order.status = NEXT[body.event]!;
      return ok(order);
    }),
  );
  const { queryClient } = renderWithClient(<OrderList as={as} page={1} />);
  await screen.findByRole("heading", { name: "Layanan 1" });
  return { orders, requests, be, reload: () => act(() => queryClient.invalidateQueries()) };
}

const title = (n = 1) => screen.getByRole("heading", { level: 2, name: `Layanan ${n}` });
const card = (n = 1) => within(title(n).closest("li") as HTMLElement);
const button = (label: string, n = 1) => card(n).getByRole("button", { name: `${label} pesanan Layanan ${n}, ${WHEN}` });
const alerts = () => screen.getByRole("alert", { name: "Notifikasi penting" });
const toasts = () => screen.getByRole("status", { name: "Notifikasi" });

function openDialog(label: "Tolak" | "Batalkan") {
  const trigger = button(label);
  trigger.focus();
  fireEvent.click(trigger);
  const dialog = screen.getByRole("dialog", { name: `${label} pesanan?` });
  const confirm = within(dialog).getByRole("button", { name: `${label} pesanan` });
  return { trigger, dialog, confirm };
}

function hold() {
  let release: (response: Response) => void = () => {};
  const respond = () => new Promise<Response>((resolve) => (release = resolve));
  return { respond, release: (response: Response) => release(response) };
}

describe("OrderCardActions", () => {
  it.each<[OrderRole, Partial<Record<OrderStatus, string[]>>]>([
    [
      "customer",
      { PENDING_PAYMENT: ["Batalkan"], PAID: ["Batalkan"], ACCEPTED: ["Batalkan"], IN_PROGRESS: ["Batalkan"] },
    ],
    [
      "provider",
      { PAID: ["Terima", "Tolak"], ACCEPTED: ["Mulai", "Batalkan"], IN_PROGRESS: ["Selesaikan", "Batalkan"] },
    ],
  ])("%s: tombol sesuai status", async (as, expected) => {
    await setup(as, ...ORDER_STATUSES);
    ORDER_STATUSES.forEach((status, index) => {
      const labels = expected[status] ?? [];
      const buttons = card(index + 1).queryAllByRole("button");
      expect(buttons.map((element) => element.textContent), status).toEqual(labels);
      for (const label of labels) expect(button(label, index + 1)).toBeInTheDocument();
    });
  });

  it.each([
    ["Terima", "PAID", "ACCEPT", "Pesanan diterima", "Mulai"],
    ["Mulai", "ACCEPTED", "START", "Pengerjaan dimulai", "Selesaikan"],
    ["Selesaikan", "IN_PROGRESS", "COMPLETE", "Pesanan selesai", null],
  ] as const)("%s langsung dikirim sekali, lalu fokus ke judul", async (label, status, event, message, next) => {
    const { requests } = await setup("provider", status);
    const target = button(label);
    target.focus();
    fireEvent.click(target);
    fireEvent.click(target);

    expect(await within(toasts()).findByText(message)).toBeInTheDocument();
    expect(requests).toEqual([{ id: "o-1", body: { event } }]);
    expect(title()).toHaveFocus();
    expect(title()).toHaveAttribute("tabindex", "-1");
    if (next) expect(button(next)).toBeInTheDocument();
    else expect(card().queryByRole("button")).not.toBeInTheDocument();
  });

  it("selama proses hanya kartu itu yang terkunci, dan fokus di kartu lain tidak direbut", async () => {
    const { be } = await setup("provider", "PAID", "PAID");
    const held = hold();
    be.respond = held.respond;
    fireEvent.click(button("Terima"));
    await waitFor(() => expect(button("Terima")).toHaveAttribute("aria-busy", "true"));
    expect(button("Tolak")).toBeDisabled();
    expect(button("Tolak")).not.toHaveAttribute("aria-busy");
    expect(button("Terima", 2)).toBeEnabled();

    button("Tolak", 2).focus();
    await waitFor(() => {
      held.release(fail(500, "INTERNAL_ERROR", "Pesan BE"));
      expect(button("Terima")).toBeEnabled();
    });
    expect(within(alerts()).getByText("Aksi belum berhasil. Coba lagi beberapa saat lagi.")).toBeInTheDocument();
    expect(button("Tolak", 2)).toHaveFocus();
  });

  it.each<[OrderRole, OrderStatus, "Tolak" | "Batalkan", string | null]>([
    ["customer", "PENDING_PAYMENT", "Batalkan", null],
    ["customer", "PAID", "Batalkan", "Pembayaran Anda"],
    ["customer", "ACCEPTED", "Batalkan", "Pembayaran Anda"],
    ["customer", "IN_PROGRESS", "Batalkan", "Pembayaran Anda"],
    ["provider", "PAID", "Tolak", "Pembayaran customer"],
    ["provider", "ACCEPTED", "Batalkan", "Pembayaran customer"],
    ["provider", "IN_PROGRESS", "Batalkan", "Pembayaran customer"],
  ])("dialog %s %s %s: catatan refund %s", async (as, status, label, refund) => {
    const { requests } = await setup(as, status);
    const { dialog, trigger } = openDialog(label);
    const note = refund ? ` ${refund} akan dikembalikan secara manual.` : "";
    expect(dialog).toHaveAccessibleDescription(`Layanan 1, ${WHEN}. Tindakan ini tidak dapat diurungkan.${note}`);

    fireEvent.click(within(dialog).getByRole("button", { name: "Kembali" }));
    expect(dialog).not.toHaveAttribute("open");
    expect(trigger).toHaveFocus();
    expect(requests).toEqual([]);
  });

  it.each([
    ["customer", "Batalkan", "CANCEL", "Pesanan dibatalkan"],
    ["provider", "Tolak", "REJECT", "Pesanan ditolak"],
  ] as const)("%s %s: dialog terkunci selama proses, sekali kirim, lalu fokus ke judul", async (as, label, event, message) => {
    const { requests, be, orders } = await setup(as, "PAID");
    const held = hold();
    be.respond = held.respond;
    const { dialog, confirm } = openDialog(label);
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(requests).toEqual([{ id: "o-1", body: { event } }]));
    expect(within(dialog).getByRole("button", { name: "Kembali" })).toBeDisabled();
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(dialog).toHaveAttribute("open");

    orders[0]!.status = NEXT[event]!;
    held.release(ok(orders[0]!));
    expect(await within(toasts()).findByText(message)).toBeInTheDocument();
    expect(dialog).not.toHaveAttribute("open");
    expect(title()).toHaveFocus();
    // Aksi sendiri tidak dilaporkan sebagai perubahan dari pihak lain.
    expect(within(alerts()).queryByRole("listitem")).not.toBeInTheDocument();
    expect(requests).toHaveLength(1);
  });

  it.each([
    ["CONFLICT", () => fail(409, "CONFLICT", "Pesan BE"), "Status pesanan sudah berubah"],
    ["FORBIDDEN", () => fail(403, "FORBIDDEN", "Pesan BE"), "Aksi tidak diizinkan"],
    ["NOT_FOUND", () => fail(404, "NOT_FOUND", "Pesan BE"), "Pesanan tidak ditemukan"],
    ["INVALID_RESPONSE", () => ok(null), "Aksi mungkin sudah berhasil"],
  ])("%s menutup dialog dan menampilkan satu toast", async (_, respond, message) => {
    const { be } = await setup("customer", "PAID");
    be.respond = respond;
    const { dialog, confirm } = openDialog("Batalkan");
    fireEvent.click(confirm);
    expect(await within(alerts()).findByText(message)).toBeInTheDocument();
    expect(within(alerts()).getAllByRole("listitem")).toHaveLength(1);
    expect(dialog).not.toHaveAttribute("open");
    expect(title()).toHaveFocus();
  });

  it.each([
    ["500", () => fail(500, "INTERNAL_ERROR", "Pesan BE"), "Aksi belum berhasil"],
    ["429", () => fail(429, "RATE_LIMITED", "Pesan BE"), "Terlalu banyak permintaan"],
    ["jaringan", () => HttpResponse.error(), "Tidak dapat terhubung"],
  ])("%s tampil inline di dialog, lalu kirim ulang berhasil", async (_, respond, message) => {
    const { be, requests } = await setup("customer", "PAID");
    be.respond = respond;
    const { dialog, confirm } = openDialog("Batalkan");
    fireEvent.click(confirm);
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(message);
    expect(within(alerts()).queryByRole("listitem")).not.toBeInTheDocument();
    expect(confirm).toBeEnabled();

    be.respond = undefined;
    fireEvent.click(confirm);
    expect(await within(toasts()).findByText("Pesanan dibatalkan")).toBeInTheDocument();
    expect(requests).toHaveLength(2);
  });

  it("batas waktu habis: pesan inline dan dialog bisa ditutup lagi", async () => {
    const { be, requests } = await setup("customer", "PAID");
    be.respond = hold().respond;
    const { dialog, confirm } = openDialog("Batalkan");
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    fireEvent.click(confirm);
    await act(() => vi.advanceTimersByTimeAsync(TRANSITION_TIMEOUT_MS));
    vi.useRealTimers();

    expect(await within(dialog).findByRole("alert")).toHaveTextContent("Server terlalu lama merespons.");
    expect(requests).toHaveLength(1);
    fireEvent.click(within(dialog).getByRole("button", { name: "Tutup" }));
    expect(dialog).not.toHaveAttribute("open");
  });

  it("401 diarahkan ke login tanpa toast", async () => {
    const { be } = await setup("customer", "PAID");
    be.respond = () => fail(401, "UNAUTHENTICATED", "Pesan BE");
    server.use(http.post(`${API}/auth/refresh`, () => fail(401, "INVALID_REFRESH_TOKEN", "Refresh token tidak valid")));
    const { dialog, confirm } = openDialog("Batalkan");
    fireEvent.click(confirm);
    await waitFor(() => expect(redirectToLogin).toHaveBeenCalled());
    await waitFor(() => expect(confirm).toBeEnabled());
    expect(within(alerts()).queryByRole("listitem")).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("alert")).not.toBeInTheDocument();
  });

  it("status berubah saat dialog terbuka: ditutup hanya bila aksinya tidak berlaku lagi", async () => {
    const { orders, reload, requests } = await setup("customer", "PENDING_PAYMENT");
    const { dialog } = openDialog("Batalkan");

    orders[0]!.status = "PAID";
    await reload();
    // Masih bisa dibatalkan, tetapi kini sudah dibayar.
    await waitFor(() => expect(dialog).toHaveAccessibleDescription(/Pembayaran Anda akan dikembalikan/));
    expect(dialog).toHaveAttribute("open");

    orders[0]!.status = "COMPLETED";
    await reload();
    expect(await within(alerts()).findByText("Status pesanan sudah berubah")).toBeInTheDocument();
    expect(dialog).not.toHaveAttribute("open");
    expect(title()).toHaveFocus();
    expect(requests).toEqual([]);
  });
});
