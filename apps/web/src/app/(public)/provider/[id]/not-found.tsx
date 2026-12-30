import Link from "next/link";

import { buttonClassName } from "@/components/ui/button";

/** Dipakai saat BE mengembalikan 404: provider tidak ada, belum diverifikasi, atau sudah dihapus. */
export default function ProviderNotFound() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-10 sm:px-6 md:py-16">
      <h1 className="text-3xl leading-tight font-extrabold tracking-tighter md:text-5xl">Provider tidak ditemukan</h1>
      <p className="text-muted-foreground md:text-lg">
        Profil ini tidak tersedia. Provider mungkin belum diverifikasi atau sudah tidak aktif.
      </p>
      <Link href="/cari" className={buttonClassName({ size: "lg", shape: "pill" })}>
        Kembali ke pencarian
      </Link>
    </div>
  );
}
