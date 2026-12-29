import type { Metadata } from "next";

import { OrderList } from "@/components/features/order/order-list";
import { parsePageParam } from "@/lib/utils/page-param";

type PageProps = { searchParams: Promise<{ page?: string | string[] }> };

export const metadata: Metadata = {
  title: "Pesanan Saya",
};

export default async function PesananPage({ searchParams }: PageProps) {
  const { page } = await searchParams;
  return <OrderList as="customer" page={parsePageParam(page)} />;
}
