import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { createElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { server } from "@/mocks/server";

import { AUTH_TIMEOUT_MS } from "./client";
import {
  createOrder,
  fetchOrder,
  fetchOrders,
  isOrderUnavailableError,
  ORDER_STATUSES,
  orderStatusLabel,
  TRANSITION_TIMEOUT_MS,
  transitionOrder,
  useOrder,
  useOrders,
  useTransitionOrder,
  type OrdersPage,
} from "./order";
import { queryKeys } from "./query-keys";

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
  it("POST dengan body tanpa harga, lalu mengembalikan order", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(URL_ORDERS, async ({ request }) => {
        bodies.push(await request.json());
        return created(createdOrder);
      }),
    );

    const order = await createOrder(input);

    expect(bodies).toEqual([input]);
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

const ORDER_ID = createdOrder.orderId;
const URL_TRANSITION = `${URL_ORDERS}/${ORDER_ID}/transitions`;

const listResponse = (items: unknown[], meta: object = {}) =>
  HttpResponse.json({
    data: items,
    error: null,
    meta: { count: items.length, total: items.length, page: 1, pageSize: 20, requestId: "r-1", ...meta },
  });
const updated = (status: string) =>
  HttpResponse.json({ data: { ...createdOrder, status }, error: null, meta: { requestId: "r-1" } });
const failed = (status: number, code: string) =>
  HttpResponse.json({ data: null, error: { code, message: "Pesan BE" }, meta: {} }, { status });

describe("fetchOrders", () => {
  it("mengirim as, page, pageSize dan mengembalikan item beserta info halaman", async () => {
    const queries: Record<string, string>[] = [];
    server.use(
      http.get(URL_ORDERS, ({ request }) => {
        queries.push(Object.fromEntries(new URL(request.url).searchParams));
        return listResponse([createdOrder], { total: 21, page: 2 });
      }),
    );

    const result = await fetchOrders("provider", 2);

    expect(queries).toEqual([{ as: "provider", page: "2", pageSize: "20" }]);
    expect(result).toMatchObject({ total: 21, page: 2, pageSize: 20 });
    expect(result.items.map((order) => order.orderId)).toEqual([ORDER_ID]);
  });

  it("satu status yang belum dikenal tidak menggagalkan seluruh daftar", async () => {
    server.use(http.get(URL_ORDERS, () => listResponse([createdOrder, { ...createdOrder, status: "DISPUTED" }])));
    const { items } = await fetchOrders("customer", 1);
    expect(items.map((order) => order.status)).toEqual(["PENDING_PAYMENT", "DISPUTED"]);
  });

  it("meta tanpa total ditolak sebagai INVALID_RESPONSE", async () => {
    server.use(http.get(URL_ORDERS, () => listResponse([], { total: undefined })));
    await expect(fetchOrders("customer", 1)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  });
});

describe("fetchOrder", () => {
  it("mengembalikan pesanan beserta customerId", async () => {
    server.use(http.get(`${URL_ORDERS}/${ORDER_ID}`, () => updated("DISPUTED")));
    await expect(fetchOrder(ORDER_ID)).resolves.toMatchObject({
      orderId: ORDER_ID,
      customerId: "u-1",
      status: "DISPUTED",
    });
  });

  it.each(["abc", "", `${ORDER_ID}/transitions`])("id tidak valid %j ditolak tanpa memanggil BE", async (id) => {
    let requests = 0;
    server.use(
      http.get("*", () => {
        requests += 1;
        return updated("PAID");
      }),
    );
    const error: unknown = await fetchOrder(id).catch((reason: unknown) => reason);
    expect(error).toMatchObject({ code: "ORDER_NOT_FOUND", status: 404 });
    expect(isOrderUnavailableError(error)).toBe(true);
    expect(requests).toBe(0);
  });
});

describe("useOrder", () => {
  it.each([
    [403, "FORBIDDEN", 1],
    [404, "NOT_FOUND", 1],
    [503, "UPSTREAM_UNAVAILABLE", 2],
  ])("error %i %s: BE dipanggil %i kali", async (status, code, expected) => {
    let requests = 0;
    server.use(
      http.get(`${URL_ORDERS}/${ORDER_ID}`, () => {
        requests += 1;
        return failed(status, code);
      }),
    );
    const queryClient = new QueryClient({ defaultOptions: { queries: { retryDelay: 0 } } });
    const { result } = renderHook(() => useOrder(ORDER_ID), {
      wrapper: ({ children }: { children: ReactNode }) =>
        createElement(QueryClientProvider, { client: queryClient }, children),
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ code, status });
    expect(requests).toBe(expected);
  });
});

describe("transitionOrder", () => {
  it("hanya mengirim event, tanpa status", async () => {
    const bodies: unknown[] = [];
    server.use(
      http.post(URL_TRANSITION, async ({ request }) => {
        bodies.push(await request.json());
        return updated("ACCEPTED");
      }),
    );
    await expect(transitionOrder({ orderId: ORDER_ID, event: "ACCEPT" })).resolves.toMatchObject({ status: "ACCEPTED" });
    expect(bodies).toEqual([{ event: "ACCEPT" }]);
  });
});

describe("useTransitionOrder", () => {
  afterEach(() => onlineManager.setOnline(true));

  const listKeys = [
    queryKeys.order.list("customer", 1),
    queryKeys.order.list("customer", 2),
    queryKeys.order.list("provider", 1),
  ];

  /** Hook dengan tiga daftar di cache; daftar tanpa observer tidak di-fetch ulang. */
  function setup() {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const page: OrdersPage = { items: [createdOrder], total: 1, page: 1, pageSize: 20 };
    listKeys.forEach((key) => queryClient.setQueryData(key, page));
    const wrapper = ({ children }: { children: ReactNode }) =>
      createElement(QueryClientProvider, { client: queryClient }, children);
    const { result } = renderHook(() => useTransitionOrder(), { wrapper });
    return {
      queryClient,
      wrapper,
      cancel: () => result.current.mutateAsync({ orderId: ORDER_ID, event: "CANCEL" }),
      invalidated: () => listKeys.map((key) => queryClient.getQueryState(key)?.isInvalidated),
    };
  }

  it("sukses: status di cache langsung diperbarui dan semua halaman daftar di-invalidasi", async () => {
    server.use(http.post(URL_TRANSITION, () => updated("CANCELLED")));
    const { queryClient, cancel, invalidated } = setup();

    await cancel();

    for (const key of listKeys) {
      expect(queryClient.getQueryData<OrdersPage>(key)?.items[0]?.status).toBe("CANCELLED");
    }
    expect(invalidated()).toEqual([true, true, true]);
  });

  it("sukses: daftar yang sedang tampil dimuat ulang dari BE", async () => {
    let listRequests = 0;
    server.use(
      http.get(URL_ORDERS, () => {
        listRequests += 1;
        return listResponse([createdOrder], { total: listRequests });
      }),
      http.post(URL_TRANSITION, () => updated("CANCELLED")),
    );
    const { wrapper, cancel } = setup();
    const { result } = renderHook(() => useOrders("customer", 1), { wrapper });
    // staleTime 0: data yang sudah ada di cache tetap dimuat ulang saat daftar dibuka.
    await waitFor(() => expect(result.current.isFetching).toBe(false));
    expect(listRequests).toBe(1);

    await cancel();

    await waitFor(() => expect(result.current.data?.total).toBe(2));
  });

  it.each([
    [409, "CONFLICT", true],
    [409, "ORDER_INVALID_TRANSITION", true],
    [403, "FORBIDDEN", true],
    [404, "NOT_FOUND", true],
    [500, "INTERNAL_ERROR", false],
  ])("error %i %s: daftar di-invalidasi = %s", async (status, code, expected) => {
    server.use(http.post(URL_TRANSITION, () => failed(status, code)));
    const { cancel, invalidated } = setup();
    await expect(cancel()).rejects.toMatchObject({ code, status });
    expect(invalidated()).toEqual([expected, expected, expected]);
  });

  it("respons 2xx yang tidak sesuai format: daftar di-invalidasi karena transisi mungkin terjadi", async () => {
    server.use(http.post(URL_TRANSITION, () => HttpResponse.json({ data: null, error: null, meta: {} })));
    const { cancel, invalidated } = setup();
    await expect(cancel()).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
    expect(invalidated()).toEqual([true, true, true]);
  });

  it("offline: langsung gagal, tidak ditahan untuk dikirim saat online lagi", async () => {
    let requests = 0;
    server.use(
      http.post(URL_TRANSITION, () => {
        requests += 1;
        return HttpResponse.error();
      }),
    );
    const { cancel, invalidated } = setup();
    onlineManager.setOnline(false);

    await expect(cancel()).rejects.toMatchObject({ code: "NETWORK_ERROR" });

    expect(requests).toBe(1);
    expect(invalidated()).toEqual([false, false, false]);
  });
});

describe("batas waktu transisi", () => {
  beforeEach(() => void vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }));
  afterEach(() => void vi.useRealTimers());

  /** Promise yang diselesaikan dari tes, untuk menahan respons BE. */
  function hold() {
    let release = () => {};
    const held = new Promise<void>((resolve) => (release = resolve));
    return { held, release: () => release() };
  }

  it("server menggantung: gagal TIMEOUT tepat di batas waktu dan daftar di-invalidasi", async () => {
    const { held, release } = hold();
    const received = hold();
    server.use(
      http.post(URL_TRANSITION, async () => {
        received.release();
        await held;
        return updated("CANCELLED");
      }),
    );
    const queryClient = new QueryClient();
    const key = queryKeys.order.list("customer", 1);
    queryClient.setQueryData<OrdersPage>(key, { items: [createdOrder], total: 1, page: 1, pageSize: 20 });
    const { result } = renderHook(() => useTransitionOrder(), {
      wrapper: ({ children }: { children: ReactNode }) =>
        createElement(QueryClientProvider, { client: queryClient }, children),
    });
    const settled = vi.fn();
    const outcome = result.current.mutateAsync({ orderId: ORDER_ID, event: "CANCEL" }).catch(settled);
    await received.held;

    await vi.advanceTimersByTimeAsync(TRANSITION_TIMEOUT_MS - 1);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await outcome;

    expect(settled).toHaveBeenCalledWith(expect.objectContaining({ code: "TIMEOUT", status: null }));
    expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);
    release();
  });

  /** Transisi selalu 401; refresh baru dijawab setelah `release`. */
  function mockExpiredAccess() {
    const { held, release } = hold();
    const refreshing = hold();
    const counts = { transitions: 0, refreshed: 0 };
    server.use(
      http.post(URL_TRANSITION, () => {
        counts.transitions += 1;
        return failed(401, "UNAUTHENTICATED");
      }),
      http.post("http://api.test/api/v1/auth/refresh", async () => {
        refreshing.release();
        await held;
        counts.refreshed += 1;
        return HttpResponse.json({ data: {}, error: null, meta: {} });
      }),
    );
    return { counts, release, refreshing: refreshing.held };
  }

  it("refresh menggantung: gagal di batas waktu auth dan transisi tidak terkirim belakangan", async () => {
    const { counts, release, refreshing } = mockExpiredAccess();
    const outcome = expect(transitionOrder({ orderId: ORDER_ID, event: "CANCEL" })).rejects.toMatchObject({
      code: "NETWORK_ERROR",
    });
    await refreshing;
    await vi.advanceTimersByTimeAsync(AUTH_TIMEOUT_MS);
    await outcome;

    release();
    vi.useRealTimers();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(counts.transitions).toBe(1);
  });

  it("menunggu lock tab lain: gagal TIMEOUT di 15 detik dan transisi tidak terkirim belakangan", async () => {
    const { counts, release } = mockExpiredAccess();
    release();
    const otherTab = hold();
    const waiting = hold();
    const request = async (_name: string, task: () => Promise<unknown>) => {
      waiting.release();
      await otherTab.held;
      return task();
    };
    Object.defineProperty(navigator, "locks", { value: { request }, configurable: true });
    try {
      const outcome = expect(transitionOrder({ orderId: ORDER_ID, event: "CANCEL" })).rejects.toMatchObject({
        code: "TIMEOUT",
      });
      await waiting.held;
      await vi.advanceTimersByTimeAsync(TRANSITION_TIMEOUT_MS);
      await outcome;

      // Lock baru didapat setelah batas waktu: refresh tetap selesai, transisi tidak diulang.
      otherTab.release();
      vi.useRealTimers();
      await waitFor(() => expect(counts.refreshed).toBe(1));
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(counts.transitions).toBe(1);
    } finally {
      Reflect.deleteProperty(navigator, "locks");
    }
  });

  it("respons sebelum batas waktu: sukses dan timer dibersihkan", async () => {
    server.use(http.post(URL_TRANSITION, () => updated("CANCELLED")));
    const clear = vi.spyOn(globalThis, "clearTimeout");
    await expect(transitionOrder({ orderId: ORDER_ID, event: "CANCEL" })).resolves.toMatchObject({ status: "CANCELLED" });
    expect(clear).toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("orderStatusLabel", () => {
  it("setiap status BE punya label", () => {
    for (const status of ORDER_STATUSES) expect(orderStatusLabel(status)).not.toBe(status);
  });

  it("memberi label Indonesia dan menampilkan status tak dikenal apa adanya", () => {
    expect(orderStatusLabel("PENDING_PAYMENT")).toBe("Menunggu pembayaran");
    expect(orderStatusLabel("CANCELLED")).toBe("Dibatalkan");
    expect(orderStatusLabel("AWAITING_PROVIDER")).toBe("AWAITING_PROVIDER");
  });
});
