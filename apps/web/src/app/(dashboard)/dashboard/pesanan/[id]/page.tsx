import type { Metadata } from "next";

import { OrderDetail } from "@/components/features/order/order-detail";

type PageProps = { params: Promise<{ id: string }> };

export const metadata: Metadata = {
  title: "Detail Pesanan",
};

export default async function DetailPesananPage({ params }: PageProps) {
  const { id } = await params;
  return <OrderDetail as="customer" id={id} />;
}
