import type { Order, OrdersPage, OrderStatus } from "@/lib/api/order";

// BE: customer membayar dulu, baru provider menjawab.
const WAITING: OrderStatus = "PAID";
const SCHEDULED: ReadonlySet<string> = new Set<OrderStatus>(["ACCEPTED", "IN_PROGRESS"]);

/** Tanggal tidak valid ditaruh paling akhir. */
const startOf = (order: Order) => Date.parse(order.scheduledAt) || Number.MAX_SAFE_INTEGER;
const byStart = (a: Order, b: Order) => startOf(a) - startOf(b);

/**
 * Pilah satu halaman pesanan, jadwal terdekat dulu. Pesanan di `held` tetap di `waiting` walau
 * statusnya sudah berubah atau tidak ada lagi di data terbaru.
 */
export function digestOrders({ items, total }: OrdersPage, held: readonly Order[] = []) {
  const heldIds = new Set(held.map((order) => order.orderId));
  const missing = held.filter(({ orderId }) => !items.some((order) => order.orderId === orderId));
  return {
    waiting: [...items, ...missing].filter((o) => o.status === WAITING || heldIds.has(o.orderId)).sort(byStart),
    schedule: items.filter((o) => SCHEDULED.has(o.status) && !heldIds.has(o.orderId)).sort(byStart),
    /** false: ada pesanan di luar yang dimuat, jadi jumlah tidak boleh disebut. */
    complete: total <= items.length,
  };
}

const NEXT_ORDER = "Pesanan baru muncul di sini setelah customer membayar.";
const ANSWER = "Sudah dibayar customer. Terima atau tolak supaya mereka tidak menunggu.";

/** Judul papan warung menurut keadaan pesanan. */
export function describeOrders(page: OrdersPage): { title: string; description: string } {
  const { waiting, schedule, complete } = digestOrders(page);
  if (page.total === 0) return { title: "Belum ada pesanan masuk", description: NEXT_ORDER };
  if (waiting.length > 0) {
    const title = complete
      ? `${waiting.length} pesanan menunggu jawaban Anda`
      : "Ada pesanan yang menunggu jawaban Anda";
    return { title, description: ANSWER };
  }
  if (!complete) {
    return {
      title: `Tidak ada yang menunggu di ${page.items.length} pesanan terbaru`,
      description: "Pesanan yang lebih lama ada di Pesanan Masuk.",
    };
  }
  return {
    title: "Semua pesanan sudah dijawab",
    description: schedule.length > 0 ? "Cek jadwal di bawah untuk pekerjaan berikutnya." : NEXT_ORDER,
  };
}
