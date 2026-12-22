import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@/mocks/server";

import { createOrder, orderStatusLabel } from "./order";
import { setSession } from "./token-store";

const URL_ORDERS = "http://api.test/api/v1/order/orders";

const input = {
  providerId: "33333333-0000-4000-8000-000000000001",
  serviceId: "55555555-0000-4000-8000-000000000001",
  scheduledAt: "2026-12-23T03:00:00.000Z",
  address: "Jl. Merdeka No. 1, Bandung",
};

const createdOrder = {
  orderId: "77777777-0000-4000-8000-000000000001",
  customerId: "u-1",
  providerId: input.providerId,
  serviceId: input.serviceId,
  serviceTitle: "Bersih Kamar Mandi",
  totalPrice: 50000,
  currency: "IDR",
  status: "PENDING_PAYMENT",
  scheduledAt: input.scheduledAt,
  address: input.address,
  notes: null,
  createdAt: "2026-12-22T03:00:00.000Z",
  updatedAt: "2026-12-22T03:00:00.000Z",
};

const created = (data: unknown) => HttpResponse.json({ data, error: null, meta: {} }, { status: 201 });

describe("createOrder", () => {
  it("POST dengan Bearer dan body tanpa harga, lalu mengembalikan order", async () => {
    setSession({ accessToken: "access-1", refreshToken: "refresh-1-aaaaaaaaaaaaaaaaaaaa" });
    const requests: { authorization: string | null; body: unknown }[] = [];
    server.use(
      http.post(URL_ORDERS, async ({ request }) => {
        requests.push({ authorization: request.headers.get("authorization"), body: await request.json() });
        return created(createdOrder);
      }),
    );

    const order = await createOrder(input);

    expect(requests).toEqual([{ authorization: "Bearer access-1", body: input }]);
    expect(order).toMatchObject({ orderId: createdOrder.orderId, totalPrice: 50000, status: "PENDING_PAYMENT" });
  });

  it("tidak gagal bila BE mengirim status atau field baru (order sudah dibuat)", async () => {
    server.use(http.post(URL_ORDERS, () => created({ ...createdOrder, status: "AWAITING_PROVIDER", extra: 1 })));
    await expect(createOrder(input)).resolves.toMatchObject({ status: "AWAITING_PROVIDER" });
  });

  it("menerima respons tanpa key notes", async () => {
    const withoutNotes = Object.fromEntries(Object.entries(createdOrder).filter(([key]) => key !== "notes"));
    server.use(http.post(URL_ORDERS, () => created(withoutNotes)));
    const order = await createOrder(input);
    expect(order.notes).toBeUndefined();
    expect(order.orderId).toBe(createdOrder.orderId);
  });

  it("respons tanpa orderId ditolak sebagai INVALID_RESPONSE", async () => {
    server.use(http.post(URL_ORDERS, () => created({ ...createdOrder, orderId: undefined })));
    await expect(createOrder(input)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  });

  it("meneruskan kode error BE", async () => {
    server.use(
      http.post(URL_ORDERS, () =>
        HttpResponse.json(
          { data: null, error: { code: "SERVICE_INACTIVE", message: "Service is inactive" }, meta: {} },
          { status: 409 },
        ),
      ),
    );
    await expect(createOrder(input)).rejects.toMatchObject({ code: "SERVICE_INACTIVE", status: 409 });
  });
});

describe("orderStatusLabel", () => {
  it("memberi label Indonesia dan menampilkan status tak dikenal apa adanya", () => {
    expect(orderStatusLabel("PENDING_PAYMENT")).toBe("Menunggu pembayaran");
    expect(orderStatusLabel("CANCELLED")).toBe("Dibatalkan");
    expect(orderStatusLabel("AWAITING_PROVIDER")).toBe("AWAITING_PROVIDER");
  });
});
