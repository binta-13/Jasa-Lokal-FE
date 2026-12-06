import type { Metadata } from "next";
import Link from "next/link";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SkipLink } from "@/components/layout/skip-link";
import { buttonClassName } from "@/components/ui/button";

// Meta robots noindex sudah ditambahkan Next.js pada respons 404.
export const metadata: Metadata = {
  title: "Halaman tidak ditemukan",
};

/**
 * 404 global untuk URL yang tidak cocok dengan route mana pun. Dirender di luar route group,
 * jadi header dan footer publik dipasang di sini. Profil provider punya not-found sendiri.
 */
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <SiteHeader />
      <main id="konten" tabIndex={-1} className="flex-1 focus:outline-hidden">
        <div className="mx-auto w-full max-w-4xl space-y-4 px-4 py-16 sm:px-6">
          <p className="text-sm font-semibold text-primary">Error 404</p>
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Halaman tidak ditemukan</h1>
          <p className="text-muted-foreground">
            Alamat yang Anda buka tidak ada atau sudah dipindahkan. Periksa kembali alamatnya, atau mulai dari beranda.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <Link href="/" className={buttonClassName()}>
              Ke beranda
            </Link>
            <Link href="/cari" className={buttonClassName({ variant: "outline" })}>
              Cari jasa
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
