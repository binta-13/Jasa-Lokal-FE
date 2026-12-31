import Link from "next/link";

import { buttonClassName } from "@/components/ui/button";

/**
 * Ajakan di pembuka dan penutup. Halaman tidak mengecek login: yang belum masuk diarahkan ke Masuk oleh
 * /dashboard/profil, dan yang sudah punya profil langsung melihat Profil Provider-nya.
 */
export function OpenStallActions({ variant }: { variant: "primary" | "highlight" }) {
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-x-6 gap-y-2 sm:flex-row sm:items-center">
        <Link href="/dashboard/profil" className={buttonClassName({ variant, size: "lg", shape: "pill" })}>
          Buka lapak
        </Link>
        <Link
          href="/register"
          className="inline-flex min-h-11 items-center justify-center rounded-md font-bold underline underline-offset-4"
        >
          Daftar akun baru
        </Link>
      </div>
      <p className="text-sm">Sudah punya lapak? “Buka lapak” membuka Profil Provider Anda.</p>
    </div>
  );
}
