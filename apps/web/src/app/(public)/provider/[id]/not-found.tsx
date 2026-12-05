import Link from "next/link";

import { buttonClassName } from "@/components/ui/button";

/** Dipakai saat BE mengembalikan 404: provider tidak ada, belum diverifikasi, atau sudah dihapus. */
export default function ProviderNotFound() {
  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Provider tidak ditemukan</h1>
      <p className="text-muted-foreground">
        Profil ini tidak tersedia. Provider mungkin belum diverifikasi atau sudah tidak aktif.
      </p>
      <Link href="/cari" className={buttonClassName()}>
        Kembali ke pencarian
      </Link>
    </div>
  );
}
