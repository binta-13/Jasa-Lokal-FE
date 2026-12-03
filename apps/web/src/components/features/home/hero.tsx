import Link from "next/link";

import { Button, buttonClassName } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="border-b bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-3xl space-y-6 text-center">
          <p className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
            Marketplace jasa lokal
          </p>
          <h1 id="hero-title" className="text-4xl leading-tight font-bold sm:text-5xl">
            Jasa terpercaya di sekitar Anda, dalam beberapa klik
          </h1>
          <p className="text-lg text-muted-foreground">
            JasaKita mempertemukan Anda dengan penyedia jasa lokal, dari servis AC hingga bersih-bersih rumah. Cari,
            pesan, bayar, dan beri ulasan di satu tempat.
          </p>

          {/* Form GET biasa: tetap berfungsi tanpa JavaScript. */}
          <form
            action="/cari"
            method="get"
            role="search"
            aria-label="Cari jasa"
            className="mx-auto flex max-w-xl flex-col gap-3 text-left sm:flex-row sm:items-end"
          >
            <Input
              label="Jasa apa yang Anda butuhkan?"
              name="q"
              type="search"
              placeholder="Contoh: servis AC"
              size="lg"
              className="flex-1"
            />
            <Button type="submit" size="lg">
              Cari
            </Button>
          </form>

          <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
            <Link href="/cari" className={buttonClassName({ variant: "outline", size: "lg" })}>
              Lihat semua jasa
            </Link>
            <Link href="/jadi-provider" className={buttonClassName({ variant: "ghost", size: "lg" })}>
              Saya ingin jadi provider
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
