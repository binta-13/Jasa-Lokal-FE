"use client";

import Link from "next/link";

import { CardsSkeleton } from "@/components/features/dashboard/query-state";
import { OrderReview } from "@/components/features/review/order-review";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useMe } from "@/lib/api/auth";
import { isOrderUnavailableError, useOrder, type Order, type OrderRole } from "@/lib/api/order";
import { useMyProvider } from "@/lib/api/provider";
import { formatDateTime, formatRupiah } from "@/lib/utils/format";

import { OrderStatusBadge } from "./order-status-badge";
import { OrderTimeline } from "./order-timeline";
import { ORDER_VIEWS } from "./order-views";

/** Halaman detail pesanan. Aksi status tetap di daftar. */
export function OrderDetail({ as, id }: { as: OrderRole; id: string }) {
  const { title, path } = ORDER_VIEWS[as];

  return (
    <div className="space-y-6">
      <Link
        href={path}
        className="inline-block text-sm font-medium text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span aria-hidden="true">← </span>Kembali ke {title}
      </Link>
      <h1 className="text-2xl font-bold text-foreground">Detail Pesanan</h1>
      <Content as={as} id={id} />
    </div>
  );
}

function Content({ as, id }: { as: OrderRole; id: string }) {
  const order = useOrder(id);
  const me = useMe();
  const myProvider = useMyProvider();
  const viewer = as === "customer" ? me : myProvider;

  // Dicek sebelum data: pesanan yang tidak lagi bisa diakses tidak ditampilkan dari cache.
  if (isOrderUnavailableError(order.error)) return <OrderNotFound />;
  if (!order.data) {
    if (order.isPending) return <CardsSkeleton />;
    return <ErrorState error={order.error} onRetry={() => void order.refetch()} />;
  }
  // `null` berarti user belum punya profil provider, bukan belum dimuat.
  if (viewer.data === undefined) {
    if (viewer.isPending) return <CardsSkeleton />;
    return <ErrorState error={viewer.error} onRetry={() => void viewer.refetch()} />;
  }

  // Hanya UX agar pesanan dibuka dari halaman yang sesuai; kontrol akses tetap di BE.
  const ownerId = as === "customer" ? order.data.customerId : order.data.providerId;
  if (viewer.data?.id !== ownerId) return <OrderNotFound />;

  return (
    <>
      {order.isError && (
        <ErrorState title="Gagal memuat data terbaru" error={order.error} onRetry={() => void order.refetch()} />
      )}
      <div className="grid items-start gap-4 lg:grid-cols-[2fr_1fr]">
        <OrderSummary order={order.data} as={as} />
        <OrderTimeline status={order.data.status} createdAt={order.data.createdAt} />
      </div>
      {/* BE hanya melayani ulasan pesanan untuk customer pemiliknya. */}
      {as === "customer" && <OrderReview orderId={order.data.orderId} status={order.data.status} />}
    </>
  );
}

function OrderNotFound() {
  return (
    <EmptyState
      headingAs="h2"
      title="Pesanan tidak ditemukan"
      description="Periksa kembali alamatnya, atau buka pesanan dari daftar."
    />
  );
}

function OrderSummary({ order, as }: { order: Order; as: OrderRole }) {
  const rows: [string, string][] = [
    ["Nomor pesanan", order.orderId],
    ["Jadwal", formatDateTime(order.scheduledAt)],
    ["Alamat", order.address],
    ...(order.notes ? [["Catatan", order.notes] satisfies [string, string]] : []),
    ["Total", formatRupiah(order.totalPrice)],
    ["Waktu dibuat", formatDateTime(order.createdAt)],
  ];

  return (
    <Card as="section" aria-labelledby="pesanan-title" className="min-w-0">
      <CardHeader className="items-start">
        <CardTitle as="h2" id="pesanan-title" className="max-w-full break-words">
          {order.serviceTitle}
        </CardTitle>
        <OrderStatusBadge status={order.status} as={as} />
      </CardHeader>
      <CardContent>
        <dl className="space-y-3 text-sm">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="whitespace-pre-line break-words text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
