import type { OrderRole } from "@/lib/api/order";

/** Teks dan path halaman pesanan untuk tiap sudut pandang. */
export const ORDER_VIEWS: Record<OrderRole, { title: string; description: string; path: string }> = {
  customer: { title: "Pesanan Saya", description: "Pesanan yang Anda buat ke provider.", path: "/dashboard/pesanan" },
  provider: {
    title: "Pesanan Masuk",
    description: "Pesanan dari customer untuk layanan Anda.",
    path: "/dashboard/pesanan-masuk",
  },
};

export const orderDetailHref = (as: OrderRole, id: string) => `${ORDER_VIEWS[as].path}/${encodeURIComponent(id)}`;

/** Id bagian ulasan di detail pesanan customer, tujuan tautan "Beri ulasan". */
export const REVIEW_SECTION_ID = "ulasan";
export const orderReviewHref = (id: string) => `${orderDetailHref("customer", id)}#${REVIEW_SECTION_ID}`;
