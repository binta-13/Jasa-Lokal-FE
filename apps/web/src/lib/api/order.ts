// SEMENTARA, pindahkan ke packages/contracts setelah JK-04.
//
// Kontrak order-service BE lewat gateway (POST /api/v1/order/orders), dari kode BE commit
// 8e74cd4. Harga dihitung BE dari layanan; FE tidak mengirim harga. `scheduledAt` wajib ISO
// UTC berakhiran "Z" dan harus setelah waktu server. BE tidak punya Idempotency-Key.
//
// Status order BE (bayar dulu: PENDING_PAYMENT -> PAID -> ACCEPTED) berbeda dengan state
// machine di CLAUDE.md (provider menerima dulu). Menunggu keputusan TL; label di bawah hanya
// menampilkan apa yang dikirim BE.
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";

import { apiRequest } from "./client";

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

const ORDER_STATUS_LABELS = new Map<string, string>([
  ["PENDING_PAYMENT", "Menunggu pembayaran"],
  ["PAID", "Sudah dibayar"],
  ["ACCEPTED", "Diterima penyedia"],
  ["IN_PROGRESS", "Sedang dikerjakan"],
  ["COMPLETED", "Selesai"],
  ["REVIEWED", "Sudah diulas"],
  ["REJECTED", "Ditolak penyedia"],
  ["CANCELLED", "Dibatalkan"],
  ["EXPIRED", "Kedaluwarsa"],
]);

/** Label status untuk UI. Status yang belum dikenal FE ditampilkan apa adanya. */
export function orderStatusLabel(status: string): string {
  return ORDER_STATUS_LABELS.get(status) ?? status;
}
