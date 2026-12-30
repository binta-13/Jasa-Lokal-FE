"use client";

import Link from "next/link";
import { useEffect, useRef, type ComponentProps, type MouseEvent } from "react";

import { CardsSkeleton } from "@/components/features/dashboard/query-state";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useOrders, type Order, type OrderRole, type OrderStatus, type OrdersPage } from "@/lib/api/order";
import { useMyProvider } from "@/lib/api/provider";
import { cn } from "@/lib/utils/cn";
import { formatDateTime, formatRupiah } from "@/lib/utils/format";

import { OrderCardActions } from "./order-card-actions";
import { OrderStatusBadge } from "./order-status-badge";
import { ORDER_VIEWS, orderDetailHref, orderReviewHref } from "./order-views";

const REFRESHING = "Memuat ulang pesanan…";
const REFRESH_FAILED = "Gagal memuat data terbaru.";

const hrefFor = (as: OrderRole, page: number) =>
  page > 1 ? `${ORDER_VIEWS[as].path}?page=${page}` : ORDER_VIEWS[as].path;
const cardLinkClass =
  "text-sm font-medium text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
const REVIEW_STATUS: OrderStatus = "COMPLETED";
const totalPagesOf = ({ total, pageSize }: OrdersPage) => Math.ceil(total / pageSize);

/** Daftar pesanan beserta aksinya. `page` dari URL, diparse di server page. */
export function OrderList({ as, page }: { as: OrderRole; page: number }) {
  const orders = useOrders(as, page);
  const { title, description } = ORDER_VIEWS[as];
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousPageRef = useRef(page);

  // Tautan paginasi yang diklik hilang saat skeleton tampil; pindahkan fokus ke judul. Dibandingkan
  // dengan nilai sebelumnya, bukan flag render pertama: Strict Mode menjalankan efek dua kali.
  useEffect(() => {
    if (previousPageRef.current === page) return;
    previousPageRef.current = page;
    headingRef.current?.focus();
  }, [page]);

  const retryRefresh = async (event: MouseEvent<HTMLButtonElement>) => {
    if (orders.isFetching) return;
    const button = event.currentTarget;
    const { isSuccess } = await orders.refetch();
    // Tombol hilang setelah berhasil. Fokus tidak direbut bila pengguna sudah pindah ke elemen lain.
    const focused = document.activeElement;
    if (isSuccess && (focused === button || focused === document.body)) headingRef.current?.focus();
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold text-foreground focus:outline-hidden">
          {title}
        </h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {/* Selalu ter-render agar perubahannya diumumkan screen reader (pola /cari). */}
      <p role="status" className="sr-only">
        {statusText(page, orders)}
      </p>
      {/* Data lama tetap tampil. Bukan region live: pengumumannya lewat status di atas. */}
      {orders.isError && orders.data && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground">{orders.isFetching ? REFRESHING : REFRESH_FAILED}</p>
          <Button variant="outline" size="sm" onClick={(event) => void retryRefresh(event)}>
            Coba lagi
          </Button>
        </div>
      )}
      <Results as={as} page={page} query={orders} />
    </div>
  );
}

function statusText(page: number, query: ReturnType<typeof useOrders>): string {
  if (query.isPending) return "Memuat pesanan…";
  // ErrorState sudah ber-role alert.
  if (!query.data) return "";
  // Teks berganti selama mencoba lagi agar kegagalan berikutnya diumumkan lagi.
  if (query.isError) return query.isFetching ? REFRESHING : `${REFRESH_FAILED} ${summaryText(page, query.data)}`;
  return summaryText(page, query.data);
}

function summaryText(page: number, data: OrdersPage): string {
  const { items, total } = data;
  if (items.length === 0) return total > 0 ? "Halaman tidak ditemukan" : "Belum ada pesanan";
  const totalPages = totalPagesOf(data);
  return `${total} pesanan${totalPages > 1 ? `, halaman ${page} dari ${totalPages}` : ""}`;
}

function Results({ as, page, query }: { as: OrderRole; page: number; query: ReturnType<typeof useOrders> }) {
  if (query.isPending) return <CardsSkeleton count={4} />;
  // Hanya bila belum ada data: muat ulang di latar yang gagal tidak menghapus daftar.
  if (!query.data) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;

  const { items, total } = query.data;
  const totalPages = totalPagesOf(query.data);

  if (items.length === 0) {
    // Halaman di luar rentang (mis. URL lama): BE menjawab data kosong dengan total tetap terisi.
    if (total > 0) {
      return (
        <EmptyState
          title="Halaman tidak ditemukan"
          description={`Daftar pesanan ini hanya ${totalPages} halaman.`}
          action={
            <Link href={hrefFor(as, 1)} className={buttonClassName({ size: "sm" })}>
              Ke halaman pertama
            </Link>
          }
        />
      );
    }
    return as === "provider" ? <ProviderEmpty /> : <CustomerEmpty />;
  }

  return (
    <>
      <ul className="grid gap-4 md:grid-cols-2">
        {items.map((order) => (
          <OrderCard key={order.orderId} order={order} as={as} />
        ))}
      </ul>
      {totalPages > 1 && <Pagination as={as} page={page} totalPages={totalPages} />}
    </>
  );
}

function CustomerEmpty() {
  return (
    <EmptyState
      title="Belum ada pesanan"
      description="Cari jasa yang Anda butuhkan, lalu buat pesanan pertama Anda."
      action={
        <Link href="/cari" className={buttonClassName({ size: "sm" })}>
          Cari jasa
        </Link>
      }
    />
  );
}

/** BE mengembalikan daftar kosong juga untuk user tanpa profil provider, jadi profilnya dicek di sini. */
function ProviderEmpty() {
  const provider = useMyProvider();
  if (provider.isPending) return <CardsSkeleton count={1} />;
  if (provider.data === null) {
    return (
      <EmptyState
        title="Anda belum terdaftar sebagai provider"
        description="Daftar jadi provider dulu untuk mulai menerima pesanan."
        action={
          <Link href="/dashboard/profil" className={buttonClassName({ size: "sm" })}>
            Jadi provider
          </Link>
        }
      />
    );
  }
  return (
    <EmptyState title="Belum ada pesanan masuk" description="Pesanan dari customer untuk layanan Anda akan tampil di sini." />
  );
}

type OrderCardProps = { order: Order; as: OrderRole; headingLevel?: "h2" | "h3" } & Pick<
  ComponentProps<typeof OrderCardActions>,
  "doneFocusRef" | "onBusyChange"
>;

export function OrderCard({ order, as, headingLevel = "h2", ...actionProps }: OrderCardProps) {
  const orderName = `${order.serviceTitle}, ${formatDateTime(order.scheduledAt)}`;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const rows: [string, string][] = [
    ["Jadwal", formatDateTime(order.scheduledAt)],
    ["Alamat", order.address],
    ...(order.notes ? [["Catatan", order.notes] satisfies [string, string]] : []),
    ["Total", formatRupiah(order.totalPrice)],
  ];

  return (
    <Card as="li" className="flex min-w-0 flex-col">
      <CardHeader className="items-start">
        {/* Menerima fokus setelah aksi selesai; -1 agar tidak masuk urutan Tab. */}
        <CardTitle
          as={headingLevel}
          ref={titleRef}
          tabIndex={-1}
          className="max-w-full rounded-sm break-words focus:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          {order.serviceTitle}
        </CardTitle>
        <OrderStatusBadge status={order.status} />
      </CardHeader>
      <CardContent className="flex-1">
        <dl className="space-y-2 text-sm">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="whitespace-pre-line break-words text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2">
          <Link
            href={orderDetailHref(as, order.orderId)}
            aria-label={`Lihat detail pesanan ${orderName}`}
            className={cardLinkClass}
          >
            Lihat detail
          </Link>
          {as === "customer" && order.status === REVIEW_STATUS && (
            <Link
              href={orderReviewHref(order.orderId)}
              aria-label={`Beri ulasan untuk pesanan ${orderName}`}
              className={cardLinkClass}
            >
              Beri ulasan
            </Link>
          )}
        </div>
      </CardContent>
      <OrderCardActions order={order} as={as} titleRef={titleRef} {...actionProps} />
    </Card>
  );
}

function Pagination({ as, page, totalPages }: { as: OrderRole; page: number; totalPages: number }) {
  const linkClass = buttonClassName({ variant: "outline", size: "sm" });
  const disabledClass = cn(linkClass, "pointer-events-none opacity-50");

  return (
    <nav aria-label="Halaman pesanan" className="flex items-center justify-between gap-3">
      {page > 1 ? (
        <Link href={hrefFor(as, page - 1)} className={linkClass} rel="prev">
          Sebelumnya
        </Link>
      ) : (
        <span className={disabledClass}>Sebelumnya</span>
      )}
      <p className="text-sm text-muted-foreground">
        Halaman {page} dari {totalPages}
      </p>
      {page < totalPages ? (
        <Link href={hrefFor(as, page + 1)} className={linkClass} rel="next">
          Berikutnya
        </Link>
      ) : (
        <span className={disabledClass}>Berikutnya</span>
      )}
    </nav>
  );
}
