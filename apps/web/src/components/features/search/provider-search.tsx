"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";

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
  type ProviderFilters,
} from "@/lib/api/provider-directory";
import { cn } from "@/lib/utils/cn";

import { CategoryChips } from "./category-chips";
import { ProviderCard } from "./provider-card";
import { searchHref } from "./search-href";
import { RESULTS_GRID, SearchSkeleton } from "./search-skeleton";

const SORT_OPTIONS = [
  { value: "rating", label: "Rating" },
  { value: "newest", label: "Terbaru" },
];

/** Area ketuk minimal 44px untuk tombol di hasil pencarian. */
const TAP_TARGET = "min-h-11";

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
    router.push(searchHref({ ...parseProviderFilters(raw), page: 1 }));
  };

  return (
    <div className="relative space-y-6">
      {/* key: form diisi ulang dari URL saat filter berubah lewat navigasi (mis. tombol back). */}
      <form
        key={toProviderQueryString(filters)}
        role="search"
        aria-label="Cari provider"
        onSubmit={onSubmit}
        className="grid grid-cols-2 items-end gap-3 rounded-3xl bg-background p-4 shadow-lg md:gap-4 md:p-6 lg:grid-cols-[2fr_1fr_1fr_auto]"
      >
        {/* Kategori dipilih lewat chip; ikut dikirim agar pencarian baru tidak melepasnya. */}
        {filters.category && <input type="hidden" name="category" value={filters.category} />}
        <Input
          label="Kata kunci"
          name="q"
          type="search"
          placeholder="Nama atau keahlian"
          defaultValue={filters.q}
          size="lg"
          shape="soft"
          className="col-span-2 lg:col-span-1"
        />
        <Input label="Kota" name="city" placeholder="Bandung" defaultValue={filters.city} size="lg" shape="soft" />
        <Select
          label="Urutkan"
          name="sort"
          options={SORT_OPTIONS}
          defaultValue={filters.sort}
          size="lg"
          shape="soft"
        />
        <Button type="submit" size="lg" shape="soft" className="col-span-2 lg:col-span-1">
          Cari
        </Button>
      </form>

      <CategoryChips filters={filters} categories={categories.data} loading={categories.isPending} />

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
  if (query.isPending) return <SearchSkeleton />;
  if (query.isError) return (
    <ErrorState error={query.error} onRetry={() => void query.refetch()} actionClassName={TAP_TARGET} />
  );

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
            <Link href={searchHref({ ...filters, page: 1 })} className={buttonClassName({ className: TAP_TARGET })}>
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
            <Link href="/cari" className={buttonClassName({ variant: "outline", className: TAP_TARGET })}>
              Hapus filter
            </Link>
          ) : undefined
        }
      />
    );
  }

  return (
    <section aria-labelledby="hasil-title" className={cn("space-y-4", query.isPlaceholderData && "opacity-85")}>
      <h2 id="hasil-title" className="text-xl font-extrabold tracking-tight">
        {meta.total} provider ditemukan
      </h2>
      <ul className={RESULTS_GRID}>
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
  const linkClass = buttonClassName({ variant: "outline", size: "sm", className: TAP_TARGET });
  const disabledClass = cn(linkClass, "pointer-events-none opacity-50");

  return (
    <nav aria-label="Halaman hasil" className="flex items-center justify-between gap-2">
      {page > 1 ? (
        <Link href={searchHref({ ...filters, page: page - 1 })} className={linkClass} rel="prev">
          Sebelumnya
        </Link>
      ) : (
        <span className={disabledClass}>
          Sebelumnya
        </span>
      )}
      <p className="text-center text-sm text-muted-foreground">
        Halaman {page} dari {totalPages}
      </p>
      {page < totalPages ? (
        <Link href={searchHref({ ...filters, page: page + 1 })} className={linkClass} rel="next">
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
