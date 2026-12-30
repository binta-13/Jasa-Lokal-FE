"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { OrderCard } from "@/components/features/order/order-card";
import { ORDER_VIEWS, orderDetailHref } from "@/components/features/order/order-views";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { orderStatusLabel, useOrders, type Order } from "@/lib/api/order";
import { formatDateTime } from "@/lib/utils/format";

import { digestOrders } from "./order-digest";
import { CardsSkeleton } from "./query-state";

const titleClass = "rounded-sm text-xl leading-11 font-extrabold tracking-tight";
const emptyClass = "rounded-3xl bg-sky p-6 font-semibold text-sky-foreground";
const linkClass = "inline-flex min-h-11 items-center rounded-sm text-sm font-bold underline underline-offset-4 hover:text-primary-hover";

/** "Menunggu jawaban" dan "Jadwal", disusun dari halaman pertama pesanan (lihat order-digest). */
export function ProviderOrders({ verified }: { verified: boolean }) {
  const orders = useOrders("provider", 1);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const lastFocusRef = useRef<Element | null>(null);
  // Kartu yang dialognya terbuka atau sedang diproses: ditahan agar fokus dan dialognya tidak ikut hilang.
  const [held, setHeld] = useState<readonly Order[]>([]);
  const hold = useCallback((order: Order, busy: boolean) => {
    setHeld((current) => {
      const others = current.filter(({ orderId }) => orderId !== order.orderId);
      if (busy) return [...others, order];
      return others.length === current.length ? current : others;
    });
  }, []);

  // Kartu bisa hilang karena data terbaru, bukan karena aksinya selesai. Fokusnya jangan ikut hilang.
  useEffect(() => {
    if (!lastFocusRef.current || lastFocusRef.current.isConnected) return;
    lastFocusRef.current = null;
    if (document.activeElement === document.body) headingRef.current?.focus();
  }, [orders.data, held]);

  const { data } = orders;
  const stale = orders.isError && data !== undefined;
  // Provider yang belum terverifikasi hanya melihat bagian ini bila memang punya pesanan, atau bila gagal dimuat.
  const empty = data ? data.total === 0 && held.length === 0 : orders.isPending && orders.errorUpdateCount === 0;
  if (!verified && empty) return null;

  const retry = async () => {
    if (orders.isFetching) return;
    const trigger = document.activeElement;
    const { isSuccess } = await orders.refetch();
    const focused = document.activeElement;
    if (isSuccess && (focused === trigger || focused === document.body)) headingRef.current?.focus();
  };

  const { waiting, schedule, complete } = digestOrders(data ?? { items: [], total: 0, page: 1, pageSize: 1 }, held);
  const loaded = data?.items.length ?? 0;
  const { path } = ORDER_VIEWS.provider;

  return (
    <div className="space-y-4">
      {/* Selalu ter-render agar perubahannya diumumkan screen reader. */}
      <p role="status" className={stale ? "text-sm text-muted-foreground" : "sr-only"}>
        {stale && (orders.isFetching ? "Memuat ulang pesanan…" : "Gagal memuat pesanan terbaru. Data di bawah mungkin sudah berubah.")}
      </p>
      {stale && (
        <Button variant="outline" size="sm" onClick={() => void retry()}>
          Coba lagi
        </Button>
      )}
      <div className="flex flex-wrap items-start gap-x-12 gap-y-7">
        <section aria-labelledby="menunggu-title" className="min-w-0 flex-[3_1_22rem] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-x-4">
            <h2 id="menunggu-title" ref={headingRef} tabIndex={-1} className={titleClass}>
              Menunggu jawaban Anda
            </h2>
            <Link href={path} className={linkClass}>
              Lihat semua
            </Link>
          </div>
          {orders.isPending && <CardsSkeleton count={2} gridClassName="grid gap-4" />}
          {orders.isError && !data && <ErrorState error={orders.error} onRetry={() => void retry()} />}
          {waiting.length > 0 && (
            <ul
              className="grid gap-4"
              onFocus={(event) => (lastFocusRef.current = event.target)}
              onBlur={() => (lastFocusRef.current = null)}
            >
              {waiting.map((order) => (
                <OrderCard
                  key={order.orderId}
                  order={order}
                  as="provider"
                  headingLevel="h3"
                  doneFocusRef={headingRef}
                  onBusyChange={hold}
                />
              ))}
            </ul>
          )}
          {data && !stale && waiting.length === 0 && (
            <div className={emptyClass}>
              {complete ? (
                <p>Tidak ada pesanan yang menunggu. Pesanan baru akan muncul di sini setelah customer membayar.</p>
              ) : (
                <>
                  <p>Tidak ada yang menunggu di {loaded} pesanan terbaru.</p>
                  <Link href={`${path}?page=2`} className={linkClass}>
                    Lihat pesanan yang lebih lama
                  </Link>
                </>
              )}
            </div>
          )}
        </section>
        {data && data.total > 0 && (schedule.length > 0 || !stale) && (
          <section aria-labelledby="jadwal-title" className="min-w-0 flex-[2_1_18rem] space-y-4">
            <h2 id="jadwal-title" className={titleClass}>
              Jadwal Anda
            </h2>
            {!complete && (
              <p className="text-sm text-muted-foreground">
                Disusun dari {loaded} pesanan terbaru dari total {data.total}.
              </p>
            )}
            {schedule.length > 0 ? (
              <Road orders={schedule} />
            ) : (
              <p className={emptyClass}>
                {complete ? "Belum ada pekerjaan di jadwal." : `Tidak ada jadwal di ${loaded} pesanan terbaru.`}
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

/** Jadwal sebagai perhentian di sepanjang jalan. */
function Road({ orders }: { orders: Order[] }) {
  return (
    <div className="relative">
      <div aria-hidden="true" className="absolute inset-y-0 left-0 w-11 rounded-full bg-road">
        <div className="mx-auto h-full w-1 bg-[repeating-linear-gradient(180deg,var(--sun)_0_14px,transparent_14px_28px)]" />
      </div>
      <ol className="space-y-7 py-3">
        {orders.map((order) => (
          <li key={order.orderId} className="relative flex gap-4.5">
            <span aria-hidden="true" className="flex w-11 shrink-0 justify-center">
              <span className="size-6.5 rounded-full rounded-bl-sm border-4 border-background bg-primary" />
            </span>
            <div className="min-w-0 space-y-0.5 text-sm">
              <p className="font-bold">{formatDateTime(order.scheduledAt)}</p>
              <h3 className="text-lg leading-tight font-extrabold tracking-tight wrap-anywhere">
                <Link href={orderDetailHref("provider", order.orderId)} className="rounded-sm hover:underline">
                  {order.serviceTitle}
                </Link>
              </h3>
              <p className="whitespace-pre-line text-muted-foreground wrap-anywhere">{order.address}</p>
              <p className="font-bold text-navy">{orderStatusLabel(order.status)}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
