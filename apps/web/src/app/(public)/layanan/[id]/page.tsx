import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";

import { ServiceDetail } from "@/components/features/service-detail/service-detail";
import { fetchService, isServiceId, serviceQueryOptions, type CatalogService } from "@/lib/api/catalog";
import {
  fetchProvider,
  isNotFoundError,
  providerQueryOptions,
  type PublicProvider,
} from "@/lib/api/provider-directory";
import { categoriesQueryOptions, fetchCategories } from "@/lib/api/search";
import { truncate } from "@/lib/utils/format";

type PageProps = { params: Promise<{ id: string }> };

// SSR tidak boleh menggantung bila BE lambat; client akan mencoba lagi sendiri.
const SSR_FETCH_TIMEOUT_MS = 3000;
const DESCRIPTION_MAX = 155;

type ServiceResult =
  | { status: "ok"; service: CatalogService; provider: PublicProvider | null }
  | { status: "not-found" }
  | { status: "error" };

const timeout = () => AbortSignal.timeout(SSR_FETCH_TIMEOUT_MS);

// Satu rangkaian request ke BE per render, dipakai bersama generateMetadata dan halaman.
// Provider 404 (tidak ada/belum VERIFIED) membuat layanan ikut tidak ditemukan; error lain
// hanya menghilangkan data provider (client mengambil ulang).
const getService = cache(async (id: string): Promise<ServiceResult> => {
  let service: CatalogService;
  try {
    service = await fetchService(id, { signal: timeout() });
  } catch (error) {
    return isNotFoundError(error) ? { status: "not-found" } : { status: "error" };
  }
  try {
    return { status: "ok", service, provider: await fetchProvider(service.providerId, { signal: timeout() }) };
  } catch (error) {
    return isNotFoundError(error) ? { status: "not-found" } : { status: "ok", service, provider: null };
  }
});

function describeService({ title, description }: CatalogService, provider: PublicProvider | null) {
  const fullTitle = provider ? `${title} oleh ${provider.displayName} di ${provider.city}` : title;
  const summary = description.trim()
    ? truncate(description, DESCRIPTION_MAX)
    : `${title}. Lihat harga dan detail layanan di JasaKita.`;
  return { title: fullTitle, description: summary };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  // Id bukan UUID ditolak tanpa memanggil BE (BE menjawab 500 untuk id seperti ini).
  if (!isServiceId(id)) notFound();
  const result = await getService(id);
  if (result.status === "not-found") notFound();
  // Gagal sementara: jangan sampai halaman error terindeks.
  if (result.status === "error") return { title: "Detail layanan", robots: { index: false } };

  const { title, description } = describeService(result.service, result.provider);
  const canonical = `/layanan/${encodeURIComponent(id)}`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website", siteName: "JasaKita" },
  };
}

export default async function ServicePage({ params }: PageProps) {
  const { id } = await params;
  if (!isServiceId(id)) notFound();
  const queryClient = new QueryClient();

  // Kategori gagal di server tidak memblokir halaman: query error tidak di-dehydrate.
  const [result] = await Promise.all([
    getService(id),
    queryClient.prefetchQuery({
      ...categoriesQueryOptions(),
      queryFn: () => fetchCategories({ signal: timeout() }),
      retry: false,
    }),
  ]);
  if (result.status === "not-found") notFound();
  if (result.status === "ok") {
    queryClient.setQueryData(serviceQueryOptions(id).queryKey, result.service);
    if (result.provider) {
      queryClient.setQueryData(providerQueryOptions(result.service.providerId).queryKey, result.provider);
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <ServiceDetail id={id} />
      </HydrationBoundary>
    </div>
  );
}
