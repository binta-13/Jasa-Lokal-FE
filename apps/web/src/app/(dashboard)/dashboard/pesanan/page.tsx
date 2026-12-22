import type { Metadata } from "next";

import { OrdersPlaceholder } from "@/components/features/dashboard/orders-placeholder";

export const metadata: Metadata = {
  title: "Pesanan Saya",
};

export default function PesananPage() {
  return (
    <OrdersPlaceholder
      title="Pesanan Saya"
      description="Pesanan yang Anda buat ke provider akan tampil di sini beserta statusnya."
    />
  );
}
