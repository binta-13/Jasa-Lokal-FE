"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";

import { CardsSkeleton } from "@/components/features/dashboard/query-state";
import { Button, buttonClassName } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  parseProviderFilters,
  toProviderQueryString,
  useProviderCategories,
  useProviders,
  type ProviderCategoryOption,
  type ProviderFilters,
} from "@/lib/api/provider-directory";
import { cn } from "@/lib/utils/cn";

import { ProviderCard } from "./provider-card";

const SORT_OPTIONS = [
  { value: "rating", label: "Rating tertinggi" },
  { value: "newest", label: "Terbaru" },
];

/** Opsi kategori. Slug dari URL yang tidak dikenal BE (mis. link lama) tetap ditampilkan apa adanya. */
function toCategoryOptions(categories: ProviderCategoryOption[] | undefined, current: string | undefined) {
  const options = [
    { value: "", label: "Semua kategori" },
    ...(categories ?? []).map((category) => ({
      value: category.slug,
      label: `${category.name} (${category.providerCount})`,
    })),
  ];
  if (current && !options.some((option) => option.value === current)) options.push({ value: current, label: current });
  return options;
}

const hrefFor = (filters: ProviderFilters) => {
  const qs = toProviderQueryString(filters);
  return qs ? `/cari?${qs}` : "/cari";
};

/** Filter dan hasil pencarian provider. `filters` dari URL (diparse di server page). */
export function ProviderSearch({ filters }: { filters: ProviderFilters }) {
  const router = useRouter();
  const providers = useProviders(filters);
  const categories = useProviderCategories();

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const raw = Object.fromEntries([...form.entries()].map(([key, value]) => [key, String(value)]));
    // Filter baru selalu mulai dari halaman 1.
    router.push(hrefFor({ ...parseProviderFilters(raw), page: 1 }));
  };

  return (
    <div className="space-y-6">
      {/* key: form diisi ulang dari URL saat filter berubah lewat navigasi (mis. tombol back). */}
      <form
        // isSuccess ikut di key: defaultValue select hanya berlaku saat mount, jadi form dibuat
        // ulang sekali bila opsi kategori baru tersedia setelah render pertama (SSR gagal).
        key={`${toProviderQueryString(filters)}|${categories.isSuccess}`}
        role="search"
        aria-label="Cari provider"
        onSubmit={onSubmit}
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] lg:items-end"
      >
        <Input label="Kata kunci" name="q" type="search" placeholder="Nama atau keahlian" defaultValue={filters.q} />
        <Input label="Kota" name="city" placeholder="Contoh: Bandung" defaultValue={filters.city} />
        <Select
          label="Kategori"
          name="category"
          options={toCategoryOptions(categories.data, filters.category)}
          defaultValue={filters.category ?? ""}
        />
        <Select label="Urutkan" name="sort" options={SORT_OPTIONS} defaultValue={filters.sort} />
        <Button type="submit">Cari</Button>
      </form>

      {/* Selalu ter-render agar perubahannya diumumkan screen reader: skeleton, empty state,
          dan daftar hasil di bawahnya saling menggantikan sehingga tidak bisa jadi region live. */}
      <p role="status" className="sr-only">
        {resultsStatus(filters, providers)}
      </p>
      <Results filters={filters} query={providers} />
    </div>
  );
}

function resultsStatus({ page }: ProviderFilters, query: ReturnType<typeof useProviders>): string {
  if (query.isPending || query.isPlaceholderData) return "Memuat hasil…";
  // ErrorState sudah ber-role alert.
  if (query.isError) return "";
  const { data, meta } = query.data;
  if (data.length === 0) return meta.total > 0 ? "Halaman tidak ditemukan" : "Provider tidak ditemukan";
  const pages = meta.totalPages > 1 ? `, halaman ${page} dari ${meta.totalPages}` : "";
  return `${meta.total} provider ditemukan${pages}`;
}

function Results({ filters, query }: { filters: ProviderFilters; query: ReturnType<typeof useProviders> }) {
  if (query.isPending) return <CardsSkeleton count={6} />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;

  const { data, meta } = query.data;
  const hasFilter = Boolean(filters.q || filters.city || filters.category);

  if (data.length === 0) {
    // Halaman di luar jangkauan (mis. URL lama) dibedakan dari pencarian tanpa hasil.
    if (meta.total > 0) {
      return (
        <EmptyState
          title="Halaman tidak ditemukan"
          description={`Hasil pencarian ini hanya ${meta.totalPages} halaman.`}
          action={
            <Link href={hrefFor({ ...filters, page: 1 })} className={buttonClassName({ size: "sm" })}>
              Ke halaman pertama
            </Link>
          }
        />
      );
    }
    return (
      <EmptyState
        title="Provider tidak ditemukan"
        description={hasFilter ? "Coba kata kunci lain, atau kosongkan filter kota dan kategori." : "Belum ada provider terverifikasi."}
        action={
          hasFilter ? (
            <Link href="/cari" className={buttonClassName({ variant: "outline", size: "sm" })}>
              Hapus filter
            </Link>
          ) : undefined
        }
      />
    );
  }

  return (
    <section aria-labelledby="hasil-title" className={cn("space-y-4", query.isPlaceholderData && "opacity-60")}>
      <h2 id="hasil-title" className="text-sm text-muted-foreground">
        {meta.total} provider ditemukan
      </h2>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((provider) => (
          <ProviderCard key={provider.id} provider={provider} />
        ))}
      </ul>
      {meta.totalPages > 1 && <Pagination filters={filters} totalPages={meta.totalPages} />}
    </section>
  );
}

function Pagination({ filters, totalPages }: { filters: ProviderFilters; totalPages: number }) {
  const { page } = filters;
  const linkClass = buttonClassName({ variant: "outline", size: "sm" });
  const disabledClass = cn(linkClass, "pointer-events-none opacity-50");

  return (
    <nav aria-label="Halaman hasil" className="flex items-center justify-between gap-3">
      {page > 1 ? (
        <Link href={hrefFor({ ...filters, page: page - 1 })} className={linkClass} rel="prev">
          Sebelumnya
        </Link>
      ) : (
        <span className={disabledClass}>
          Sebelumnya
        </span>
      )}
      <p className="text-sm text-muted-foreground">
        Halaman {page} dari {totalPages}
      </p>
      {page < totalPages ? (
        <Link href={hrefFor({ ...filters, page: page + 1 })} className={linkClass} rel="next">
          Berikutnya
        </Link>
      ) : (
        <span className={disabledClass}>
          Berikutnya
        </span>
      )}
    </nav>
  );
}
