import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";

import { API, fail, mockSession, ok, renderWithClient } from "@/components/features/dashboard/dashboard-test-utils";
import { OrderDetail } from "@/components/features/order/order-detail";
import { server } from "@/mocks/server";

const ID = "77777777-0000-4000-8000-000000000001";
const saved = (rating: number, comment: string | null) => ({
  reviewId: "r-1",
  orderId: ID,
  providerId: "p-1",
  customerId: "u-1",
  rating,
  comment,
  createdAt: "2026-12-24T03:00:00.000Z",
});
const notFound = () => fail(404, "NOT_FOUND", "Pesan BE");
const unavailable = () => fail(503, "UPSTREAM_UNAVAILABLE", "Pesan BE");

/** Pesanan COMPLETED tanpa ulasan. Isi `be` bisa diganti di tengah tes. */
async function setup(post: () => Response | Promise<Response>) {
  const be = { status: "COMPLETED", get: notFound as () => Response, post };
  const calls = { posts: [] as unknown[], orders: 0, transitions: 0 };
  mockSession({ provider: false });
  server.use(
    http.get(`${API}/order/orders/:id`, () => {
      calls.orders += 1;
      return ok({
        orderId: ID,
        customerId: "u-1",
        providerId: "p-1",
        serviceId: "s-1",
        serviceTitle: "Servis AC",
        totalPrice: 50000,
        currency: "IDR",
        status: be.status,
        scheduledAt: "2026-12-23T03:00:00.000Z",
        address: "Jl. Merdeka No. 1, Bandung",
        notes: null,
        createdAt: "2026-12-22T03:00:00.000Z",
      });
    }),
    http.post(`${API}/order/orders/:id/transitions`, () => {
      calls.transitions += 1;
      return fail(500, "INTERNAL_ERROR", "Tidak boleh dipanggil");
    }),
    http.get(`${API}/review/reviews/order/:id`, () => be.get()),
    http.post(`${API}/review/reviews`, async ({ request }) => {
      calls.posts.push(await request.json());
      return be.post();
    }),
  );
  renderWithClient(<OrderDetail as="customer" id={ID} />);
  await screen.findByRole("group", { name: /^Rating/ });
  return { be, calls };
}

const star = (rating: number) => screen.getByRole("radio", { name: `${rating} dari 5 bintang` });
/** Bintang terisi, dari kiri ke kanan. */
const filledStars = () =>
  screen.getAllByRole("radio").map((radio) => {
    const icon = radio.closest("label")?.querySelector("svg");
    const [filled, empty] = [icon?.classList.contains("fill-primary"), icon?.classList.contains("fill-background")];
    expect(filled).toBe(!empty);
    return filled;
  });
const commentField = () => screen.getByRole("textbox", { name: "Komentar (opsional)" });
const submitButton = () => screen.getByRole("button", { name: "Kirim ulasan" });
const heading = () => screen.getByRole("heading", { level: 2, name: "Ulasan" });
const formGone = () => waitFor(() => expect(screen.queryByRole("radio")).not.toBeInTheDocument());

function fillAndSubmit(rating = 4, comment = " Rapi ") {
  fireEvent.click(star(rating));
  fireEvent.change(commentField(), { target: { value: comment } });
  fireEvent.click(submitButton());
}

function expectInputKept() {
  expect(star(4)).toBeChecked();
  expect(commentField()).toHaveValue(" Rapi ");
}

describe("form ulasan", () => {
  afterEach(() => window.history.replaceState(null, "", "/"));

  it("lima radio berlabel dalam satu grup, dan pilihan terlihat dari bentuk bintang", async () => {
    await setup(unavailable);
    const group = within(screen.getByRole("group", { name: /^Rating/ }));
    expect(group.getAllByRole("radio")).toHaveLength(5);
    expect(new Set(group.getAllByRole("radio").map((radio) => radio.getAttribute("name")))).toEqual(new Set(["rating"]));
    expect(filledStars()).toEqual([false, false, false, false, false]);
    expect(screen.getByText("Belum dipilih")).toBeInTheDocument();

    fireEvent.click(star(3));
    expect(star(3)).toBeChecked();
    expect(filledStars()).toEqual([true, true, true, false, false]);
    fireEvent.click(star(1));
    expect(filledStars()).toEqual([true, false, false, false, false]);
    // Tanpa #ulasan di URL, fokus tidak dipindahkan.
    expect(heading()).not.toHaveFocus();
  });

  it("menolak rating kosong dan komentar terlalu panjang tanpa mengirim", async () => {
    const { calls } = await setup(unavailable);
    fireEvent.change(commentField(), { target: { value: "a".repeat(2001) } });
    fireEvent.click(submitButton());
    expect(await screen.findByText("Pilih rating 1 sampai 5 bintang.")).toBeInTheDocument();
    expect(star(1)).toHaveAccessibleDescription("Pilih rating 1 sampai 5 bintang.");
    expect(star(1)).toHaveFocus();
    expect(screen.getByText("Komentar maksimal 2000 karakter.")).toBeInTheDocument();
    expect(calls.posts).toEqual([]);
  });

  it("klik ganda mengirim sekali, ulasan langsung tampil walau status belum berubah, lalu pesanan dimuat ulang", async () => {
    const { calls } = await setup(() => ok(saved(4, "Rapi"), 201));
    const ordersBefore = calls.orders;
    fillAndSubmit();
    fireEvent.click(submitButton());

    await formGone();
    const region = within(screen.getByRole("region", { name: "Ulasan" }));
    expect(region.getByText("4 dari 5 bintang")).toBeInTheDocument();
    expect(region.getByText("Rapi")).toBeInTheDocument();
    expect(await screen.findByText("Ulasan terkirim")).toBeInTheDocument();
    expect(heading()).toHaveFocus();
    await waitFor(() => expect(calls.orders).toBe(ordersBefore + 1));
    expect(calls.posts).toEqual([{ orderId: ID, rating: 4, comment: "Rapi" }]);
    expect(calls.transitions).toBe(0);
  });

  it("komentar kosong tidak dikirim", async () => {
    const { calls } = await setup(() => ok(saved(5, null), 201));
    fillAndSubmit(5, "   ");
    await formGone();
    expect(calls.posts).toEqual([{ orderId: ID, rating: 5 }]);
  });

  it.each([
    ["REVIEW_NOT_ELIGIBLE", () => fail(409, "REVIEW_NOT_ELIGIBLE", "Pesan BE"), /sedang diproses/],
    ["503", unavailable, /belum terkirim/],
    ["jaringan putus", () => HttpResponse.error(), /Periksa koneksi/],
  ])("%s: isian tetap ada, tidak diulang otomatis, dan bisa dikirim lagi", async (_name, respond, message) => {
    const { be, calls } = await setup(respond);
    fillAndSubmit();
    expect(await screen.findByText(message)).toBeInTheDocument();
    expectInputKept();
    expect(calls.posts).toHaveLength(1);

    be.post = () => ok(saved(4, "Rapi"), 201);
    await waitFor(() => expect(submitButton()).toBeEnabled());
    fireEvent.click(submitButton());
    await formGone();
    expect(calls.posts).toHaveLength(2);
  });

  it.each([
    ["REVIEW_EXISTS", () => fail(409, "REVIEW_EXISTS", "Pesan BE"), "Pesanan ini sudah pernah diulas"],
    ["respons 201 tidak sesuai format", () => ok({}, 201), "Ulasan terkirim"],
  ])("%s: memuat dan menampilkan ulasan yang tersimpan", async (_name, respond, title) => {
    const { be, calls } = await setup(respond);
    be.get = () => ok(saved(2, "Ulasan tersimpan"));
    fillAndSubmit();
    expect(await screen.findByText("Ulasan tersimpan")).toBeInTheDocument();
    expect(await screen.findByText(title)).toBeInTheDocument();
    expect(screen.queryByRole("radio")).not.toBeInTheDocument();
    expect(heading()).toHaveFocus();
    expect(calls.posts).toHaveLength(1);
  });

  it("REVIEW_EXISTS tetapi ulasan gagal dimuat: isian tetap ada dan bisa dimuat lagi", async () => {
    const { be } = await setup(() => fail(409, "REVIEW_EXISTS", "Pesan BE"));
    be.get = unavailable;
    fillAndSubmit();
    const load = await screen.findByRole("button", { name: "Muat ulasan" }, { timeout: 3000 });
    expect(screen.getByText(/ulasannya belum dapat dimuat/)).toBeInTheDocument();
    expectInputKept();

    be.get = () => ok(saved(2, "Ulasan tersimpan"));
    await waitFor(() => expect(load).toBeEnabled());
    fireEvent.click(load);
    expect(await screen.findByText("Ulasan tersimpan")).toBeInTheDocument();
  });

  it("status menjadi REVIEWED selagi ulasan gagal dimuat: error tampil, bukan bagian yang hilang", async () => {
    const { be } = await setup(() => fail(409, "REVIEW_EXISTS", "Pesan BE"));
    be.get = unavailable;
    be.status = "REVIEWED";
    fillAndSubmit();
    expect(await screen.findByText("Gagal memuat ulasan", {}, { timeout: 3000 })).toBeInTheDocument();
  });

  it("dibuka lewat #ulasan: fokus pindah ke judul bagian", async () => {
    window.history.replaceState(null, "", "/dashboard/pesanan/x#ulasan");
    await setup(unavailable);
    expect(heading()).toHaveFocus();
  });
});
