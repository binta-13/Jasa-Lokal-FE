import type { Metadata } from "next";

import { OrderList } from "@/components/features/order/order-list";
import { parsePageParam } from "@/lib/utils/page-param";

type PageProps = { searchParams: Promise<{ page?: string | string[] }> };

export const metadata: Metadata = {
  title: "Pesanan Masuk",
};

export default async function PesananMasukPage({ searchParams }: PageProps) {
  const { page } = await searchParams;
  return <OrderList as="provider" page={parsePageParam(page)} />;
}
