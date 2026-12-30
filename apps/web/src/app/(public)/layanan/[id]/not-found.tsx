import Link from "next/link";

import { buttonClassName } from "@/components/ui/button";

/** Dipakai untuk id tidak valid, 404 dari BE, layanan nonaktif, atau provider yang tidak tersedia. */
export default function ServiceNotFound() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-10 sm:px-6 md:py-16">
      <h1 className="text-3xl leading-tight font-extrabold tracking-tighter md:text-5xl">Layanan tidak ditemukan</h1>
      <p className="text-muted-foreground md:text-lg">
        Layanan ini tidak tersedia. Layanan mungkin sudah tidak aktif atau penyedianya belum diverifikasi.
      </p>
      <Link href="/cari" className={buttonClassName({ size: "lg", shape: "pill" })}>
        Kembali ke pencarian
      </Link>
    </div>
  );
}
