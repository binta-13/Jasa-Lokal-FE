import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SessionGate } from "@/components/features/dashboard/session-gate";
import { OrderPage } from "@/components/features/order/order-page";
import { PageHeading } from "@/components/layout/page-heading";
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
    <div className="min-h-dvh bg-sky text-sky-foreground">
      <div className="mx-auto max-w-6xl space-y-5 px-4 pt-1.5 pb-11 sm:px-6 md:space-y-7 md:pt-6 md:pb-22">
        <div>
          <Link
            href={`/layanan/${encodeURIComponent(id)}`}
            className="inline-flex min-h-11 items-center rounded-sm text-sm font-bold underline underline-offset-4 hover:text-accent-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            Kembali ke detail layanan
          </Link>
          <PageHeading title="Pesan layanan" />
        </div>
        <SessionGate>
          <OrderPage id={id} />
        </SessionGate>
      </div>
    </div>
  );
}
