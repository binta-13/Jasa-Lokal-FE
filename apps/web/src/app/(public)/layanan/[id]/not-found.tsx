import Link from "next/link";

import { buttonClassName } from "@/components/ui/button";

/** Dipakai untuk id tidak valid, 404 dari BE, layanan nonaktif, atau provider yang tidak tersedia. */
export default function ServiceNotFound() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Layanan tidak ditemukan</h1>
      <p className="text-muted-foreground">
        Layanan ini tidak tersedia. Layanan mungkin sudah tidak aktif atau penyedianya belum diverifikasi.
      </p>
      <Link href="/cari" className={buttonClassName()}>
        Kembali ke pencarian
      </Link>
    </div>
  );
}
