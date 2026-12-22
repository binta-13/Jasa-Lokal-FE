import type { Metadata } from "next";

import { OrdersPlaceholder } from "@/components/features/dashboard/orders-placeholder";

export const metadata: Metadata = {
  title: "Pesanan Masuk",
};

export default function PesananMasukPage() {
  return (
    <OrdersPlaceholder
      title="Pesanan Masuk"
      description="Pesanan dari customer untuk layanan Anda akan tampil di sini untuk diterima atau ditolak."
    />
  );
}
