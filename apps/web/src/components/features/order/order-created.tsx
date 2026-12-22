"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { orderStatusLabel, type CreatedOrder } from "@/lib/api/order";
import { formatDateTime, formatRupiah } from "@/lib/utils/format";

/**
 * Layar setelah order dibuat (201). Sengaja netral: alur berikutnya (bayar dulu menurut BE, atau
 * provider menerima dulu menurut kickoff) menunggu keputusan TL. Ganti di komponen ini saja,
 * mis. redirect ke halaman pembayaran (JK-35). Tautan ke daftar pesanan menunggu JK-29.
 */
export function OrderCreated({ order }: { order: CreatedOrder }) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Form hilang dari DOM; pindahkan fokus agar screen reader tidak kehilangan posisi.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const rows: [string, string][] = [
    ["Nomor pesanan", order.orderId],
    ["Layanan", order.serviceTitle],
    ["Jadwal", formatDateTime(order.scheduledAt)],
    ["Alamat", order.address],
    ["Total", formatRupiah(order.totalPrice)],
    ["Status", orderStatusLabel(order.status)],
  ];
  if (order.notes) rows.splice(4, 0, ["Catatan", order.notes]);

  return (
    <section aria-labelledby="pesanan-dibuat-title" className="space-y-6">
      <div className="space-y-1">
        <h2
          id="pesanan-dibuat-title"
          ref={headingRef}
          tabIndex={-1}
          className="text-xl font-semibold text-foreground focus:outline-hidden"
        >
          Pesanan berhasil dibuat
        </h2>
        <p className="text-sm text-muted-foreground">Simpan nomor pesanan di bawah sebagai referensi.</p>
      </div>
      <Card>
        <CardContent className="pt-6">
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[auto_1fr]">
            {rows.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="whitespace-pre-line break-words text-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>
      <div className="flex flex-wrap gap-3">
        <Link href="/dashboard" className={buttonClassName()}>
          Ke dashboard
        </Link>
        <Link href="/cari" className={buttonClassName({ variant: "outline" })}>
          Lihat layanan lain
        </Link>
      </div>
    </section>
  );
}
