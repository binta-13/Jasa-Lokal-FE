import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SessionGate } from "@/components/features/dashboard/session-gate";
import { OrderPage } from "@/components/features/order/order-page";
import { isServiceId } from "@/lib/api/catalog";

export const metadata: Metadata = {
  title: "Pesan layanan",
  robots: { index: false, follow: false },
};

type PageProps = { params: Promise<{ id: string }> };

/**
 * Form order (wajib login). Halaman detail layanan tetap publik; semua panggilan terproteksi
 * (/auth/me lewat SessionGate, /provider/me, POST order) hanya terjadi di halaman ini.
 * h1 di luar SessionGate agar tetap ada selama sesi diperiksa.
 */
export default async function OrderServicePage({ params }: PageProps) {
  const { id } = await params;
  // Id bukan UUID ditolak tanpa memanggil BE; ditangani not-found milik segmen [id].
  if (!isServiceId(id)) notFound();

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 px-4 py-8 sm:px-6">
      <Link
        href={`/layanan/${encodeURIComponent(id)}`}
        className="inline-block text-sm font-medium text-primary hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span aria-hidden="true">← </span>Kembali ke detail layanan
      </Link>
      <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Pesan layanan</h1>
      <SessionGate>
        <OrderPage id={id} />
      </SessionGate>
    </div>
  );
}
