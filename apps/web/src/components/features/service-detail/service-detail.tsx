"use client";

import Link from "next/link";
import { notFound } from "next/navigation";

import { PROFILE_BODY, SECTION_TITLE } from "@/components/features/provider-detail/provider-front";
import { ProviderCard } from "@/components/features/search/provider-card";
import { CategoryPill } from "@/components/features/stall/category-pill";
import { buttonClassName } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { PriceTag } from "@/components/ui/price-tag";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategories, useService, type CatalogService } from "@/lib/api/catalog";
import { isNotFoundError, useProvider } from "@/lib/api/provider-directory";

import { ServiceDetailSkeleton } from "./service-detail-skeleton";
import { ServiceHero } from "./service-hero";

/**
 * Detail layanan publik. Data biasanya sudah di-prefetch di server; bila SSR gagal (bukan 404),
 * query diambil ulang di sini. Id tidak valid, layanan nonaktif, dan 404 memakai not-found route.
 */
export function ServiceDetail({ id }: { id: string }) {
  const service = useService(id);

  if (service.isPending) return <ServiceDetailSkeleton />;
  if (service.isError) {
    if (isNotFoundError(service.error)) notFound();
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-10 sm:px-6 md:py-16">
        <h1 className="text-3xl leading-tight font-extrabold tracking-tighter md:text-5xl">Detail layanan</h1>
        <ErrorState error={service.error} onRetry={() => void service.refetch()} />
      </div>
    );
  }

  const data = service.data;
  return (
    <article aria-labelledby="service-title">
      <ServiceHero
        heading={
          <>
            <ServiceCategory categoryId={data.categoryId} />
            <h1
              id="service-title"
              className="text-4xl leading-none font-extrabold tracking-tighter text-balance wrap-anywhere md:text-6xl lg:text-7xl"
            >
              {data.title}
            </h1>
          </>
        }
        price={<HangingPrice service={data} />}
        action={<OrderLink serviceId={data.id} />}
      />
      <div className={PROFILE_BODY}>
        <div className="grid gap-10 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <section aria-labelledby="deskripsi-title" className="space-y-3.5">
            <h2 id="deskripsi-title" className={SECTION_TITLE}>
              Deskripsi
            </h2>
            <p className="max-w-prose whitespace-pre-line wrap-anywhere md:text-lg">{data.description}</p>
          </section>
          <ProviderSummary providerId={data.providerId} />
        </div>
      </div>
    </article>
  );
}

/** Di layar lebar label harga miring dan bergantung pada tali, yang ujungnya tepat di lubang label. */
function HangingPrice({ service }: { service: CatalogService }) {
  return (
    <div className="relative flex max-w-full lg:-rotate-3">
      <PriceTag price={service.price} priceType={service.priceType} size="lg" />
      <svg
        aria-hidden="true"
        viewBox="0 0 24 220"
        fill="none"
        className="absolute bottom-1/2 left-9.75 hidden h-55 w-6 lg:block"
      >
        <path d="M18 0C-10 80 32 130 12 220" strokeWidth="4" className="stroke-primary" />
      </svg>
    </div>
  );
}

// Nama kategori dari daftar kategori (service hanya membawa categoryId). Bila belum ada, pil tidak tampil.
function ServiceCategory({ categoryId }: { categoryId: string }) {
  const categories = useCategories();
  const category = categories.data?.find((item) => item.id === categoryId);
  if (!category) return null;
  return <CategoryPill name={category.name} slug={category.slug} />;
}

// Tampil untuk semua orang. Login dan cek layanan milik sendiri ada di halaman /pesan, agar
// halaman publik ini tidak memanggil endpoint terproteksi.
function OrderLink({ serviceId }: { serviceId: string }) {
  return (
    <Link
      href={`/layanan/${encodeURIComponent(serviceId)}/pesan`}
      className={buttonClassName({ size: "lg", shape: "pill", className: "w-full md:w-auto" })}
    >
      Pesan layanan
    </Link>
  );
}

function ProviderSummary({ providerId }: { providerId: string }) {
  const provider = useProvider(providerId);

  let content;
  if (provider.isPending) {
    content = (
      <div role="status" aria-busy="true">
        <span className="sr-only">Memuat info penyedia…</span>
        <Skeleton className="h-72" />
      </div>
    );
  } else if (provider.isError) {
    // Provider tidak ada atau belum VERIFIED: layanan ikut dianggap tidak ditemukan.
    if (isNotFoundError(provider.error)) notFound();
    content = <ErrorState error={provider.error} onRetry={() => void provider.refetch()} />;
  } else {
    // Kartu yang sama dengan /cari; elemennya <li>, jadi dibungkus <ul>.
    content = (
      <ul>
        <ProviderCard provider={provider.data} />
      </ul>
    );
  }

  return (
    <section aria-labelledby="penyedia-title" className="min-w-0 space-y-4.5">
      <h2 id="penyedia-title" className={SECTION_TITLE}>
        Penyedia jasa
      </h2>
      {content}
    </section>
  );
}
