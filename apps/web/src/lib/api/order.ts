// SEMENTARA, pindahkan ke packages/contracts setelah JK-04.
//
// Kontrak order-service BE lewat gateway (/api/v1/order/orders), dari kode BE commit
// 8e74cd4. Harga dihitung BE dari layanan; FE tidak mengirim harga. `scheduledAt` wajib ISO
// UTC berakhiran "Z" dan harus setelah waktu server. BE tidak punya Idempotency-Key.
//
// Alur status mengikuti BE (keputusan TL, JK-29): bayar dulu, PENDING_PAYMENT -> PAID ->
// ACCEPTED -> IN_PROGRESS -> COMPLETED -> REVIEWED. Status hanya berubah lewat POST transisi
// dengan `event`; FE tidak pernah mengirim status.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { ApiError, apiGet, apiRequest } from "./client";
import { queryKeys } from "./query-keys";

export type CreateOrderInput = {
  providerId: string;
  serviceId: string;
  /** ISO UTC berakhiran "Z", mis. hasil `Date#toISOString()`. */
  scheduledAt: string;
  address: string;
  /** Tidak dikirim bila kosong (BE menyimpan "" sebagai null). */
  notes?: string;
};

// Sengaja longgar: hanya field yang dipakai FE, dan `status` berupa string. Respons 201 berarti
// order SUDAH dibuat; bila parse gagal karena BE menambah status/field, user akan mengira gagal
// lalu mengirim ulang dan membuat order ganda.
const createdOrderSchema = z.object({
  orderId: z.string(),
  providerId: z.string(),
  serviceId: z.string(),
  serviceTitle: z.string(),
  totalPrice: z.number(),
  currency: z.string(),
  status: z.string(),
  scheduledAt: z.string(),
  address: z.string(),
  // Kontrak BE: nullable().optional(); key bisa tidak ada.
  notes: z.string().nullish(),
  createdAt: z.string(),
});
export type CreatedOrder = z.infer<typeof createdOrderSchema>;

const createOrderResponseSchema = z.object({ data: createdOrderSchema, error: z.null(), meta: z.object({}) });

export async function createOrder(input: CreateOrderInput): Promise<CreatedOrder> {
  const response = await apiRequest("/api/v1/order/orders", createOrderResponseSchema, { method: "POST", body: input });
  return response.data;
}

export function useCreateOrder() {
  return useMutation({
    mutationFn: createOrder,
    // Tanpa idempotency di BE, mengulang otomatis bisa membuat order ganda.
    retry: false,
  });
}

/** Sudut pandang daftar pesanan, nilai query `as` di BE. */
export type OrderRole = "customer" | "provider";

/** Event transisi yang boleh dikirim FE. Event sistem dan REVIEW (JK-37) sengaja tidak ada. */
export type OrderAction = "ACCEPT" | "REJECT" | "START" | "COMPLETE" | "CANCEL";

/** Bentuk pesanan di daftar dan respons transisi, sama longgarnya dengan respons buat order. */
export type Order = CreatedOrder;

export const ORDERS_PAGE_SIZE = 20;

const ordersResponseSchema = z.object({
  data: z.array(createdOrderSchema),
  error: z.null(),
  meta: z.object({
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
  }),
});

export type OrdersPage = { items: Order[]; total: number; page: number; pageSize: number };

/** Satu halaman pesanan, terbaru dulu. `as=provider` tanpa profil provider menghasilkan daftar kosong. */
export async function fetchOrders(
  as: OrderRole,
  page: number,
  { signal }: { signal?: AbortSignal } = {},
): Promise<OrdersPage> {
  const { data, meta } = await apiGet("/api/v1/order/orders", ordersResponseSchema, {
    query: new URLSearchParams({ as, page: String(page), pageSize: String(ORDERS_PAGE_SIZE) }),
    signal,
  });
  return { items: data, ...meta };
}

export function useOrders(as: OrderRole, page: number) {
  return useQuery({
    queryKey: queryKeys.order.list(as, page),
    queryFn: ({ signal }) => fetchOrders(as, page, { signal }),
    // Status bisa diubah pihak lain, dan order baru harus langsung terlihat setelah dibuat.
    staleTime: 0,
    retry: 1,
  });
}

// Detail pesanan: GET /api/v1/order/orders/:id. BE tidak memvalidasi format id, jadi id divalidasi
// dulu tanpa memanggil BE. z.guid() sengaja longgar, lihat isServiceId di catalog.ts.
const orderIdSchema = z.guid();
export const isOrderId = (id: string): boolean => orderIdSchema.safeParse(id).success;

const orderDetailSchema = createdOrderSchema.extend({ customerId: z.string() });
export type OrderDetail = z.infer<typeof orderDetailSchema>;

const orderDetailResponseSchema = z.object({ data: orderDetailSchema, error: z.null(), meta: z.object({}) });

/** Id tidak valid diperlakukan sama dengan 404 dari BE. */
export async function fetchOrder(id: string, { signal }: { signal?: AbortSignal } = {}): Promise<OrderDetail> {
  if (!isOrderId(id)) throw new ApiError("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.", 404);
  const response = await apiGet(`/api/v1/order/orders/${encodeURIComponent(id)}`, orderDetailResponseSchema, {
    signal,
  });
  return response.data;
}

/** Pesanan tidak ada (404) atau bukan milik user (403). Keduanya final dan tampil sama di UI. */
export const isOrderUnavailableError = (error: unknown): boolean =>
  error instanceof ApiError && (error.status === 403 || error.status === 404);

export function useOrder(id: string) {
  return useQuery({
    queryKey: queryKeys.order.detail(id),
    queryFn: ({ signal }) => fetchOrder(id, { signal }),
    // Status bisa diubah pihak lain.
    staleTime: 0,
    retry: (failureCount, error) => !isOrderUnavailableError(error) && failureCount < 1,
  });
}

export type TransitionOrderInput = { orderId: string; event: OrderAction };

/** Dialog konfirmasi terkunci selama transisi berjalan, jadi server yang menggantung harus dibatasi. */
export const TRANSITION_TIMEOUT_MS = 15_000;

export async function transitionOrder({ orderId, event }: TransitionOrderInput): Promise<Order> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Race, bukan hanya signal: refresh token di dalam apiRequest tidak menerima signal. Signal tetap
  // perlu agar transisi tidak terkirim belakangan bila refresh itu baru selesai setelah batas waktu.
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new ApiError("TIMEOUT", "Server terlalu lama merespons.", null));
      controller.abort();
    }, TRANSITION_TIMEOUT_MS);
  });
  const request = apiRequest(
    `/api/v1/order/orders/${encodeURIComponent(orderId)}/transitions`,
    createOrderResponseSchema,
    { method: "POST", body: { event }, signal: controller.signal },
  );
  try {
    return (await Promise.race([request, timeout])).data;
  } finally {
    clearTimeout(timer);
  }
}

/** Error yang berarti daftar di layar sudah tidak sesuai dengan data BE. */
function isStaleOrderError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  // INVALID_RESPONSE (BE menjawab 2xx) dan TIMEOUT: transisi mungkin sudah terjadi.
  if (error.code === "INVALID_RESPONSE" || error.code === "TIMEOUT") return true;
  return error.status === 403 || error.status === 404 || error.status === 409;
}

export function useTransitionOrder() {
  const queryClient = useQueryClient();
  // Sengaja tidak ditunggu: aksi sudah selesai walau muat ulang daftar lambat atau gagal.
  const refreshLists = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.order.lists });
  };

  return useMutation({
    mutationFn: transitionOrder,
    retry: false,
    // Default "online" menahan mutasi saat offline lalu mengirimnya sendiri ketika online lagi.
    // Aksi seperti CANCEL harus langsung gagal agar pengguna yang memutuskan untuk mengulang.
    networkMode: "always",
    onSuccess: (updated) => {
      // Pasang snapshot BE dulu agar tombol untuk status lama tidak sempat tampil lagi.
      queryClient.setQueriesData<OrdersPage>({ queryKey: queryKeys.order.lists }, (current) =>
        current && {
          ...current,
          items: current.items.map((order) => (order.orderId === updated.orderId ? updated : order)),
        },
      );
      refreshLists();
    },
    onError: (error) => {
      if (isStaleOrderError(error)) refreshLists();
    },
  });
}

export const ORDER_STATUSES = [
  "PENDING_PAYMENT",
  "PAID",
  "ACCEPTED",
  "IN_PROGRESS",
  "COMPLETED",
  "REVIEWED",
  "REJECTED",
  "CANCELLED",
  "EXPIRED",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Menunggu pembayaran",
  PAID: "Sudah dibayar",
  ACCEPTED: "Diterima penyedia",
  IN_PROGRESS: "Sedang dikerjakan",
  COMPLETED: "Selesai",
  REVIEWED: "Sudah diulas",
  REJECTED: "Ditolak penyedia",
  CANCELLED: "Dibatalkan",
  EXPIRED: "Kedaluwarsa",
};
// Map, bukan objek biasa, agar status seperti "constructor" tidak cocok dengan prototype.
const ORDER_STATUS_LABELS = new Map<string, string>(Object.entries(STATUS_LABELS));

/** Label status untuk UI. Status yang belum dikenal FE ditampilkan apa adanya. */
export function orderStatusLabel(status: string): string {
  return ORDER_STATUS_LABELS.get(status) ?? status;
}
