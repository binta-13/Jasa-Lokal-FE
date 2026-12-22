import Link from "next/link";

import { buttonClassName } from "@/components/ui/button";

/** Band ajakan penutup (latar hitam): untuk pencari jasa dan calon provider. */
export function ClosingCta() {
  return (
    <section aria-labelledby="cta-title" className="bg-inverse text-inverse-foreground">
      <div className="mx-auto max-w-3xl space-y-6 px-4 py-20 text-center sm:px-6">
        <h2 id="cta-title" className="text-3xl font-bold sm:text-4xl">
          Siap menemukan jasa yang Anda butuhkan?
        </h2>
        <p className="text-lg text-inverse-muted">
          Mulai cari jasa sekarang. Punya keahlian? Aktifkan mode provider dari akun yang sama dan terima pesanan dari
          pelanggan di sekitar Anda.
        </p>
        <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Link href="/cari" className={buttonClassName({ size: "lg" })}>
            Cari Jasa
          </Link>
          <Link
            href="/jadi-provider"
            className="rounded-md px-4 py-2 font-medium underline underline-offset-4 hover:decoration-primary hover:decoration-2"
          >
            Gabung jadi provider
          </Link>
        </div>
      </div>
    </section>
  );
}
