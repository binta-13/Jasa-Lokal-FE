import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { ProviderDetail } from "@/components/features/provider-detail/provider-detail";
import { fetchProviderServices, providerServicesQueryOptions } from "@/lib/api/catalog";
import {
  fetchProvider,
  isNotFoundError,
  providerQueryOptions,
  type PublicProvider,
} from "@/lib/api/provider-directory";
import { fetchProviderReviews, providerReviewsQueryOptions } from "@/lib/api/review";

type PageProps = { params: Promise<{ id: string }> };

// SSR tidak boleh menggantung bila BE lambat; client akan mencoba lagi sendiri.
const SSR_FETCH_TIMEOUT_MS = 3000;
const DESCRIPTION_MAX = 155;

type ProviderResult = { status: "ok"; provider: PublicProvider } | { status: "not-found" } | { status: "error" };

// Satu request ke BE per render, dipakai bersama generateMetadata dan halaman.
const getProvider = cache(async (id: string): Promise<ProviderResult> => {
  try {
    return { status: "ok", provider: await fetchProvider(id, { signal: AbortSignal.timeout(SSR_FETCH_TIMEOUT_MS) }) };
  } catch (error) {
    return isNotFoundError(error) ? { status: "not-found" } : { status: "error" };
  }
});

function truncate(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max / 2 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
}

function describeProvider({ displayName, bio, city, categories }: PublicProvider) {
  const categoryNames = categories.slice(0, 2).map((category) => category.name).join(", ");
  const title = categoryNames ? `${displayName}, ${categoryNames} di ${city}` : `${displayName} di ${city}`;
  const description = bio?.trim()
    ? truncate(bio, DESCRIPTION_MAX)
    : `${displayName}, penyedia jasa${categoryNames ? ` ${categoryNames}` : ""} terverifikasi di ${city}. Lihat layanan dan harga di JasaKita.`;
  return { title, description };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const result = await getProvider(id);
  if (result.status === "not-found") notFound();
  // Gagal sementara: jangan sampai halaman error terindeks.
  if (result.status === "error") return { title: "Profil provider", robots: { index: false } };

  const { title, description } = describeProvider(result.provider);
  const canonical = `/provider/${encodeURIComponent(id)}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "profile", siteName: "JasaKita" },
  };
}

export default async function ProviderPage({ params }: PageProps) {
  const { id } = await params;
  const queryClient = new QueryClient();

  // Layanan atau ulasan gagal di server tidak memblokir halaman: query error tidak di-dehydrate, client mengambil ulang.
  const [result] = await Promise.all([
    getProvider(id),
    queryClient.prefetchQuery({
      ...providerServicesQueryOptions(id),
      queryFn: () => fetchProviderServices(id, { signal: AbortSignal.timeout(SSR_FETCH_TIMEOUT_MS) }),
      retry: false,
    }),
    queryClient.prefetchInfiniteQuery({
      ...providerReviewsQueryOptions(id),
      queryFn: ({ pageParam }) =>
        fetchProviderReviews(id, pageParam, { signal: AbortSignal.timeout(SSR_FETCH_TIMEOUT_MS) }),
      retry: false,
    }),
  ]);
  if (result.status === "not-found") notFound();
  if (result.status === "ok") queryClient.setQueryData(providerQueryOptions(id).queryKey, result.provider);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <ProviderDetail id={id} />
      </HydrationBoundary>
    </div>
  );
}
