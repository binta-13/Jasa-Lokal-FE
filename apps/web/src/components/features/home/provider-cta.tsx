import Link from "next/link";

import { buttonClassName } from "@/components/ui/button";

export function ProviderCta() {
  return (
    <section aria-labelledby="provider-cta-title" className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="flex flex-col items-start gap-6 rounded-xl bg-primary px-6 py-10 text-primary-foreground sm:px-10 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl space-y-3">
          <h2 id="provider-cta-title" className="text-2xl font-bold sm:text-3xl">
            Punya keahlian? Jadikan penghasilan.
          </h2>
          <p className="opacity-90">
            Aktifkan mode provider dari akun yang sama, tampilkan layanan Anda, dan terima pesanan dari pelanggan di
            sekitar Anda.
          </p>
        </div>
        <Link
          href="/jadi-provider"
          className={buttonClassName({ variant: "secondary", size: "lg" })}
        >
          Gabung jadi provider
        </Link>
      </div>
    </section>
  );
}
