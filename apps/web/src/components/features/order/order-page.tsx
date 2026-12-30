"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { useState } from "react";

import { buttonClassName } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useService } from "@/lib/api/catalog";
import type { CreatedOrder } from "@/lib/api/order";
import { useMyProvider } from "@/lib/api/provider";
import { isNotFoundError } from "@/lib/api/provider-directory";

import { OrderCreated } from "./order-created";
import { ORDER_LAYOUT, OrderForm } from "./order-form";

/**
 * Isi halaman /layanan/[id]/pesan setelah SessionGate (user pasti login). h1 ada di page.tsx.
 * Layanan tidak ada/nonaktif memakai not-found milik segmen [id].
 */
export function OrderPage({ id }: { id: string }) {
  const service = useService(id);
  // Hanya untuk menolak memesan layanan sendiri. BE tidak melarangnya, jadi bila gagal
  // (selain 404, yang berarti bukan provider) form tetap tampil (fail-open).
  const myProvider = useMyProvider();
  const [createdOrder, setCreatedOrder] = useState<CreatedOrder | null>(null);

  if (createdOrder) return <OrderCreated order={createdOrder} />;

  if (service.isError) {
    if (isNotFoundError(service.error)) notFound();
    return <ErrorState error={service.error} onRetry={() => void service.refetch()} />;
  }

  if (service.isPending || myProvider.isPending) {
    return (
      <div role="status" aria-busy="true" className={ORDER_LAYOUT}>
        <span className="sr-only">Memuat form pesanan…</span>
        <Skeleton className="h-60 lg:order-last" />
        <Skeleton className="h-128" />
      </div>
    );
  }

  if (myProvider.data?.id === service.data.providerId) {
    return (
      <EmptyState
        headingAs="h2"
        title="Ini layanan Anda sendiri, jadi tidak bisa dipesan."
        description="Anda bisa mengubah atau menonaktifkan layanan ini dari dashboard provider."
        action={
          <Link href="/dashboard/layanan" className={buttonClassName({ variant: "outline", shape: "pill" })}>
            Kelola layanan saya
          </Link>
        }
      />
    );
  }

  return (
    <OrderForm
      service={service.data}
      onCreated={setCreatedOrder}
      onReloadService={async () => (await service.refetch()).isSuccess}
    />
  );
}
