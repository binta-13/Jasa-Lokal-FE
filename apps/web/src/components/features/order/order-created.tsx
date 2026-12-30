"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { buttonClassName } from "@/components/ui/button";
import { DateBox } from "@/components/ui/date-box";
import { Receipt } from "@/components/ui/receipt";
import { orderStatusLabel, type CreatedOrder } from "@/lib/api/order";
import { formatDateTime, formatRupiah } from "@/lib/utils/format";

/**
 * Layar setelah order dibuat (201). Langkah berikutnya adalah pembayaran (JK-35); saat halamannya
 * tersedia, cukup ubah komponen ini, mis. redirect ke sana.
 */
export function OrderCreated({ order }: { order: CreatedOrder }) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Form hilang dari DOM; pindahkan fokus agar screen reader tidak kehilangan posisi.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <section aria-labelledby="pesanan-dibuat-title" className="mx-auto max-w-2xl space-y-6">
      <Receipt>
        <div className="flex items-center gap-4">
          <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-success">
            <svg viewBox="0 0 24 24" fill="none" className="size-8 stroke-success-foreground">
              <path d="m5 12 5 5 9-10" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <h2
            id="pesanan-dibuat-title"
            ref={headingRef}
            tabIndex={-1}
            className="min-w-0 scroll-mt-24 text-2xl leading-tight font-extrabold tracking-tight focus:outline-hidden md:text-4xl"
          >
            Pesanan berhasil dibuat
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">Simpan nomor pesanan di bawah sebagai referensi.</p>
        <div className="flex gap-4 border-t-2 border-dashed border-input pt-4.5">
          <DateBox iso={order.scheduledAt} />
          <dl className="min-w-0 space-y-3">
            <Row label="Layanan" value={order.serviceTitle} />
            <Row label="Jadwal" value={formatDateTime(order.scheduledAt)} />
          </dl>
        </div>
        <dl className="space-y-3 border-t-2 border-dashed border-input pt-4.5">
          <Row wide label="Nomor pesanan" value={order.orderId} />
          <Row wide label="Alamat" value={order.address} />
          {order.notes && <Row wide label="Catatan" value={order.notes} />}
          <Row wide label="Total" value={formatRupiah(order.totalPrice)} />
          <Row wide label="Status" value={orderStatusLabel(order.status)} />
        </dl>
      </Receipt>
      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
        <Link href="/dashboard/pesanan" className={buttonClassName({ size: "lg", shape: "pill" })}>
          Lihat pesanan saya
        </Link>
        <Link href="/dashboard" className={buttonClassName({ variant: "outline", size: "lg", shape: "pill" })}>
          Ke dashboard
        </Link>
        <Link href="/cari" className={buttonClassName({ variant: "outline", size: "lg", shape: "pill" })}>
          Lihat layanan lain
        </Link>
      </div>
    </section>
  );
}

/** `wide`: label di kiri dan nilai di kanan mulai layar sedang; selain itu bertumpuk. */
function Row({ label, value, wide = false }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? "sm:grid sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-baseline sm:gap-x-4" : undefined}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-semibold wrap-anywhere whitespace-pre-line">{value}</dd>
    </div>
  );
}
