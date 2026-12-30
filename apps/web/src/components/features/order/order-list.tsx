"use client";

import Link from "next/link";
import { useEffect, useRef, type MouseEvent } from "react";

import { CardsSkeleton } from "@/components/features/dashboard/query-state";
import { PageHeading } from "@/components/layout/page-heading";
import { Button, buttonClassName } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useOrders, type OrderRole, type OrdersPage } from "@/lib/api/order";
import { useMyProvider } from "@/lib/api/provider";
import { cn } from "@/lib/utils/cn";

import { OrderCard } from "./order-card";
import { ORDER_VIEWS } from "./order-views";

const REFRESHING = "Memuat ulang pesanan…";
const REFRESH_FAILED = "Gagal memuat data terbaru.";

// Dua kolom hanya bila tiap kartu muat 25rem di samping sidebar.
const GRID = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,25rem),1fr))] gap-4";

const hrefFor = (as: OrderRole, page: number) =>
  page > 1 ? `${ORDER_VIEWS[as].path}?page=${page}` : ORDER_VIEWS[as].path;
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
      <PageHeading title={title} description={description} titleRef={headingRef} />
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
  if (query.isPending) return <CardsSkeleton count={4} gridClassName={GRID} />;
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
      <ul className={GRID}>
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
