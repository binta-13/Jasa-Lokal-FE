import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import type { Metadata } from "next";
import { cache } from "react";

import { ProviderSearch } from "@/components/features/search/provider-search";
import {
  fetchProviderCategories,
  fetchProviders,
  parseProviderFilters,
  providerCategoriesQueryOptions,
  providersQueryOptions,
  toProviderQueryString,
  type ProviderCategoryOption,
  type ProviderFilters,
  type RawSearchParams,
} from "@/lib/api/provider-directory";

type PageProps = { searchParams: Promise<RawSearchParams> };

// SSR tidak boleh menggantung bila BE lambat; client akan mencoba lagi sendiri.
const SSR_FETCH_TIMEOUT_MS = 3000;

// Satu request ke BE per render, dipakai bersama generateMetadata dan halaman.
// Gagal -> null: halaman tetap tampil, client mengambil ulang.
const getCategories = cache(async (): Promise<ProviderCategoryOption[] | null> => {
  try {
    return await fetchProviderCategories({ signal: AbortSignal.timeout(SSR_FETCH_TIMEOUT_MS) });
  } catch {
    return null;
  }
});

function describe({ q, city, category }: ProviderFilters, categories: ProviderCategoryOption[] | null): string {
  const categoryName = category ? (categories?.find((item) => item.slug === category)?.name ?? category) : undefined;
  return [q && `"${q}"`, categoryName && `kategori ${categoryName}`, city && `di ${city}`].filter(Boolean).join(" ");
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const filters = parseProviderFilters(await searchParams);
  const subject = describe(filters, filters.category ? await getCategories() : null);
  const qs = toProviderQueryString({ ...filters, page: 1, sort: "rating" });
  return {
    title: subject ? `Cari provider ${subject}` : "Cari Jasa",
    description: `Temukan penyedia jasa lokal terverifikasi${subject ? ` ${subject}` : ""} di JasaKita, lengkap dengan rating dan ulasan.`,
    // Kanonik tanpa page/sort agar variasi urutan tidak terindeks sebagai halaman terpisah.
    alternates: { canonical: qs ? `/cari?${qs}` : "/cari" },
  };
}

export default async function CariPage({ searchParams }: PageProps) {
  const filters = parseProviderFilters(await searchParams);
  const queryClient = new QueryClient();

  // Gagal di server tidak memblokir halaman: query error tidak di-dehydrate, client mengambil ulang.
  const [, categories] = await Promise.all([
    queryClient.prefetchQuery({
      ...providersQueryOptions(filters),
      queryFn: () => fetchProviders(filters, { signal: AbortSignal.timeout(SSR_FETCH_TIMEOUT_MS) }),
      retry: false,
    }),
    getCategories(),
  ]);
  if (categories) queryClient.setQueryData(providerCategoriesQueryOptions().queryKey, categories);

  return (
    <>
      <div className="bg-sky text-sky-foreground">
        <div className="mx-auto max-w-6xl space-y-2 px-4 pt-5 pb-24 sm:px-6 md:pt-10">
          <h1 className="text-4xl leading-tight font-extrabold tracking-tighter md:text-6xl">Siapa yang Anda cari?</h1>
          <p className="text-muted-foreground md:text-lg">Provider lokal yang sudah diverifikasi JasaKita.</p>
        </div>
      </div>
      {/* Panel pencarian menumpang di tepi bawah latar langit. */}
      <div className="mx-auto -mt-16 w-full max-w-6xl px-4 pb-16 sm:px-6 md:pb-24">
        <HydrationBoundary state={dehydrate(queryClient)}>
          <ProviderSearch filters={filters} />
        </HydrationBoundary>
      </div>
    </>
  );
}
