import type { OrderAction, OrderRole, OrderStatus } from "@/lib/api/order";

const NONE: readonly OrderAction[] = [];

const ACTIONS: Record<OrderStatus, Record<OrderRole, readonly OrderAction[]>> = {
  // BE mengizinkan provider CANCEL di sini, tetapi untuk provider pesanan ini hanya informatif.
  PENDING_PAYMENT: { customer: ["CANCEL"], provider: NONE },
  PAID: { customer: ["CANCEL"], provider: ["ACCEPT", "REJECT"] },
  ACCEPTED: { customer: ["CANCEL"], provider: ["START", "CANCEL"] },
  IN_PROGRESS: { customer: ["CANCEL"], provider: ["COMPLETE", "CANCEL"] },
  // "Beri ulasan" untuk customer bukan transisi: berupa tautan di OrderCard.
  COMPLETED: { customer: NONE, provider: NONE },
  REVIEWED: { customer: NONE, provider: NONE },
  REJECTED: { customer: NONE, provider: NONE },
  CANCELLED: { customer: NONE, provider: NONE },
  EXPIRED: { customer: NONE, provider: NONE },
};
// Map, bukan objek biasa, agar status seperti "constructor" tidak cocok dengan prototype.
const ACTIONS_BY_STATUS = new Map<string, Record<OrderRole, readonly OrderAction[]>>(Object.entries(ACTIONS));

/**
 * Aksi yang masuk akal ditampilkan untuk (status, peran), aksi utama lebih dulu. Hanya untuk
 * tampilan: BE tetap penentu terakhir. Status yang belum dikenal FE tidak punya aksi.
 */
export function getOrderActions(status: string, role: OrderRole): readonly OrderAction[] {
  return ACTIONS_BY_STATUS.get(status)?.[role] ?? NONE;
}
