"use client";

import { CardsSkeleton } from "@/components/features/dashboard/query-state";
import { OrderReview } from "@/components/features/review/order-review";
import { BackLink } from "@/components/layout/back-link";
import { PageHeading } from "@/components/layout/page-heading";
import { DateBox } from "@/components/ui/date-box";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useMe } from "@/lib/api/auth";
import { isOrderUnavailableError, useOrder, type Order, type OrderRole } from "@/lib/api/order";
import { useMyProvider } from "@/lib/api/provider";
import { formatDateTime, formatRupiah } from "@/lib/utils/format";

import { OrderStatusBadge } from "./order-status-badge";
import { getTimelineSteps, OrderTimeline } from "./order-timeline";
import { ORDER_VIEWS } from "./order-views";

/** Halaman detail pesanan. Aksi status tetap di daftar. */
export function OrderDetail({ as, id }: { as: OrderRole; id: string }) {
  const { title, path } = ORDER_VIEWS[as];

  return (
    <div className="space-y-6">
      <div>
        <BackLink href={path}>Kembali ke {title}</BackLink>
        <PageHeading title="Detail Pesanan" />
      </div>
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
      <OrderTimeline status={order.data.status} as={as} createdAt={order.data.createdAt} />
      {/* Berdampingan bila keduanya ada dan muat; sendirian selebar halaman. */}
      <div className="flex flex-wrap items-start gap-6 *:min-w-0 *:flex-[1_1_23rem]">
        <OrderSummary order={order.data} as={as} />
        {/* BE hanya melayani ulasan pesanan untuk customer pemiliknya. */}
        {as === "customer" && <OrderReview orderId={order.data.orderId} status={order.data.status} />}
      </div>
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
    ["Jadwal", formatDateTime(order.scheduledAt)],
    ["Alamat", order.address],
    ...(order.notes ? [["Catatan", order.notes] satisfies [string, string]] : []),
    ["Nomor pesanan", order.orderId],
    ["Waktu dibuat", formatDateTime(order.createdAt)],
  ];

  return (
    <section aria-labelledby="pesanan-title" className="space-y-5.5 rounded-3xl border-2 bg-background p-5 md:p-7">
      <div className="flex gap-4 md:gap-4.5">
        <DateBox iso={order.scheduledAt} />
        <div className="min-w-0 space-y-1.5">
          <h2 id="pesanan-title" className="text-xl leading-tight font-extrabold tracking-tight wrap-anywhere md:text-2xl">
            {order.serviceTitle}
          </h2>
          {/* Badge ada di kartu timeline, yang tidak tampil bila status belum dikenal FE. */}
          {!getTimelineSteps(order.status) && <OrderStatusBadge status={order.status} as={as} />}
          <dl>
            <dt className="text-sm text-muted-foreground">Total</dt>
            <dd className="text-xl leading-tight font-extrabold tracking-tight wrap-anywhere md:text-2xl">
              {formatRupiah(order.totalPrice)}
            </dd>
          </dl>
        </div>
      </div>
      <dl className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,18rem),1fr))] gap-x-7 gap-y-3.5">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="font-semibold wrap-anywhere whitespace-pre-line">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
