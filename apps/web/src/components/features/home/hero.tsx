import Link from "next/link";

import { Button, buttonClassName } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { facts } from "./home-content";
import { OrderIllustration } from "./order-illustration";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="border-b bg-surface">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-16 pb-12 sm:px-6 lg:grid-cols-2 lg:pt-24">
        <div className="space-y-6">
          <p className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 text-sm font-medium">
            <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
            Marketplace jasa lokal
          </p>
          <h1 id="hero-title" className="text-4xl leading-tight font-bold sm:text-5xl">
            Jasa terpercaya <span className="text-primary">di sekitar Anda</span>, dalam beberapa klik
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            JasaKita mempertemukan Anda dengan penyedia jasa lokal, dari servis AC hingga bersih-bersih rumah. Cari,
            pesan, bayar, dan beri ulasan di satu tempat.
          </p>

          {/* Form GET biasa: tetap berfungsi tanpa JavaScript. */}
          <form
            action="/cari"
            method="get"
            role="search"
            aria-label="Cari jasa"
            className="flex max-w-xl flex-col gap-3 sm:flex-row sm:items-end"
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

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/cari" className={buttonClassName({ variant: "outline", size: "lg" })}>
              Lihat semua jasa
            </Link>
            <Link href="/jadi-provider" className={buttonClassName({ variant: "ghost", size: "lg" })}>
              Saya ingin jadi provider
            </Link>
          </div>
        </div>

        <OrderIllustration />
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <dl className="grid grid-cols-2 gap-6 border-t pt-8 lg:grid-cols-4">
          {facts.map((fact) => (
            <div key={fact.value} className="flex flex-col-reverse gap-1">
              <dt className="text-sm text-muted-foreground">{fact.label}</dt>
              <dd className="text-2xl font-bold text-primary">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
