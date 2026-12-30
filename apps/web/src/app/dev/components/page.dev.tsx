// Katalog komponen UI (JK-14). Hanya tersedia saat `next dev`:
// ekstensi `.dev.tsx` tidak terdaftar di pageExtensions saat build (lihat next.config.ts).
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

import { ModalDemo, ToastDemo } from "./interactive-demos";

export const metadata: Metadata = {
  title: "Katalog komponen",
  robots: { index: false, follow: false },
};

const buttonVariants: ButtonVariant[] = ["primary", "secondary", "outline", "ghost", "destructive", "highlight", "success"];
const sizes: ButtonSize[] = ["sm", "md", "lg"];
const cityOptions = [
  { value: "jakarta", label: "Jakarta" },
  { value: "bandung", label: "Bandung" },
  { value: "surabaya", label: "Surabaya" },
  { value: "medan", label: "Medan (segera)", disabled: true },
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-6">
      <h2 id={id} className="border-b pb-2 text-xl font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
}

export default function ComponentsCatalogPage() {
  return (
    <main className="mx-auto max-w-5xl space-y-12 px-4 py-10 sm:px-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">Katalog komponen</h1>
        <p className="text-muted-foreground">Hanya untuk pengembangan. Tidak ada di build produksi.</p>
      </header>

      <Section id="button" title="Button">
        <Group title="Varian">
          <div className="flex flex-wrap gap-3">
            {buttonVariants.map((variant) => (
              <Button key={variant} variant={variant}>
                {variant}
              </Button>
            ))}
          </div>
        </Group>
        <Group title="Ukuran">
          <div className="flex flex-wrap items-center gap-3">
            {sizes.map((size) => (
              <Button key={size} size={size}>
                Ukuran {size}
              </Button>
            ))}
          </div>
        </Group>
        <Group title="Disabled">
          <div className="flex flex-wrap gap-3">
            {buttonVariants.map((variant) => (
              <Button key={variant} variant={variant} disabled>
                {variant}
              </Button>
            ))}
          </div>
        </Group>
        <Group title="Loading">
          <div className="flex flex-wrap items-center gap-3">
            {sizes.map((size) => (
              <Button key={size} size={size} loading>
                Menyimpan
              </Button>
            ))}
            <Button variant="outline" loading>
              Memuat
            </Button>
          </div>
        </Group>
      </Section>

      <Section id="input" title="Input">
        <div className="grid gap-6 sm:grid-cols-2">
          <Input label="Nama lengkap" placeholder="Budi Santoso" />
          <Input label="Email" type="email" helperText="Kami tidak membagikan email Anda." />
          <Input label="Nomor HP" required defaultValue="0812" error="Nomor HP minimal 10 digit" />
          <Input label="Kode referal" disabled defaultValue="JASA2026" helperText="Tidak dapat diubah." />
        </div>
        <Group title="Ukuran">
          <div className="grid gap-4 sm:grid-cols-3">
            {sizes.map((size) => (
              <Input key={size} label={`Ukuran ${size}`} size={size} placeholder="Placeholder" />
            ))}
          </div>
        </Group>
      </Section>

      <Section id="select" title="Select">
        <div className="grid gap-6 sm:grid-cols-2">
          <Select label="Kota" placeholder="Pilih kota" options={cityOptions} />
          <Select
            label="Kota (dengan helper)"
            options={cityOptions}
            defaultValue="bandung"
            helperText="Opsi Medan dinonaktifkan."
          />
          <Select label="Kota layanan" required placeholder="Pilih kota" options={cityOptions} error="Kota wajib dipilih" />
          <Select label="Kota (disabled)" disabled options={cityOptions} defaultValue="jakarta" />
        </div>
        <Group title="Ukuran">
          <div className="grid gap-4 sm:grid-cols-3">
            {sizes.map((size) => (
              <Select key={size} label={`Ukuran ${size}`} size={size} placeholder="Pilih" options={cityOptions} />
            ))}
          </div>
        </Group>
      </Section>

      <Section id="skeleton" title="Skeleton">
        <div className="grid gap-6 sm:grid-cols-2">
          <Group title="Bentuk">
            <div className="flex items-center gap-4">
              <Skeleton shape="circle" className="size-12" />
              <Skeleton shape="rect" className="h-12 w-24" />
              <Skeleton shape="text" className="w-32" />
            </div>
          </Group>
          <Group title="Contoh: kartu layanan sedang dimuat">
            <div aria-busy="true" aria-label="Memuat layanan">
              <Card>
                <CardHeader>
                  <Skeleton shape="text" className="w-2/3" />
                  <Skeleton shape="text" className="w-1/3" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-24 w-full" />
                </CardContent>
              </Card>
            </div>
          </Group>
        </div>
      </Section>

      <Section id="card" title="Card">
        <ul className="grid gap-6 sm:grid-cols-2">
          <Card as="li">
            <CardHeader>
              <CardTitle>Varian outline</CardTitle>
              <CardDescription>Bawaan. Border tipis tanpa bayangan.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm">Isi kartu memakai CardContent.</p>
            </CardContent>
            <CardFooter>
              <Button size="sm">Pesan</Button>
              <Button size="sm" variant="ghost">
                Detail
              </Button>
            </CardFooter>
          </Card>
          <Card as="li" variant="elevated">
            <CardHeader>
              <CardTitle>Varian elevated</CardTitle>
              <CardDescription>Memakai token shadow-md.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm">Cocok untuk kartu yang perlu menonjol.</p>
            </CardContent>
          </Card>
        </ul>
      </Section>

      <Section id="modal" title="Modal">
        <ModalDemo />
      </Section>

      <Section id="toast" title="Toast">
        <ToastDemo />
      </Section>
    </main>
  );
}
