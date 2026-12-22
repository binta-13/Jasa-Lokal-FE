"use client";

import Link from "next/link";
import { notFound } from "next/navigation";

import { buttonClassName } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useCategories, useService, type CatalogService } from "@/lib/api/catalog";
import { isNotFoundError, useProvider } from "@/lib/api/provider-directory";
import { formatRating, formatRupiah } from "@/lib/utils/format";

import { ServiceDetailSkeleton } from "./service-detail-skeleton";

const headingClass = "text-2xl font-bold text-foreground sm:text-3xl";
const sectionTitleClass = "text-lg font-semibold text-foreground";
const focusRing = "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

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
      <div className="space-y-4">
        <h1 className={headingClass}>Detail layanan</h1>
        <ErrorState error={service.error} onRetry={() => void service.refetch()} />
      </div>
    );
  }

  const data = service.data;
  return (
    <article aria-labelledby="service-title" className="space-y-8">
      <header className="space-y-3">
        <CategoryChip categoryId={data.categoryId} />
        <h1 id="service-title" className={headingClass}>
          {data.title}
        </h1>
        <ServicePrice service={data} />
      </header>
      <section aria-labelledby="deskripsi-title" className="space-y-2">
        <h2 id="deskripsi-title" className={sectionTitleClass}>
          Deskripsi
        </h2>
        <p className="whitespace-pre-line text-foreground">{data.description}</p>
      </section>
      <div>
        <OrderLink serviceId={data.id} />
      </div>
      <ProviderSummary providerId={data.providerId} />
    </article>
  );
}

function ServicePrice({ service }: { service: CatalogService }) {
  return (
    <p className="text-2xl font-semibold text-foreground">
      {formatRupiah(service.price)}
      {service.priceType === "HOURLY" && <span className="text-base font-normal text-muted-foreground"> / jam</span>}
    </p>
  );
}

// Nama kategori dari daftar kategori (service hanya membawa categoryId). Bila belum ada, chip tidak tampil.
function CategoryChip({ categoryId }: { categoryId: string }) {
  const categories = useCategories();
  const category = categories.data?.find((item) => item.id === categoryId);
  if (!category) return null;
  return (
    <Link
      href={`/cari?category=${encodeURIComponent(category.slug)}`}
      className={`inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground hover:bg-secondary/80 ${focusRing}`}
    >
      {category.name}
    </Link>
  );
}

// Tampil untuk semua orang. Login dan cek layanan milik sendiri ada di halaman /pesan, agar
// halaman publik ini tidak memanggil endpoint terproteksi.
function OrderLink({ serviceId }: { serviceId: string }) {
  return (
    <Link href={`/layanan/${encodeURIComponent(serviceId)}/pesan`} className={buttonClassName({ size: "lg" })}>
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
        <Skeleton className="h-28" />
      </div>
    );
  } else if (provider.isError) {
    // Provider tidak ada atau belum VERIFIED: layanan ikut dianggap tidak ditemukan.
    if (isNotFoundError(provider.error)) notFound();
    content = <ErrorState error={provider.error} onRetry={() => void provider.refetch()} />;
  } else {
    const data = provider.data;
    content = (
      <Card>
        <CardContent className="space-y-1 pt-6">
          <p className="font-semibold text-foreground">{data.displayName}</p>
          <p className="text-sm text-muted-foreground">{data.city}</p>
          <p className="text-sm text-muted-foreground">
            {data.ratingCount > 0 ? (
              <>
                <span aria-hidden="true" className="text-primary">
                  ★{" "}
                </span>
                <span className="font-semibold text-foreground">{formatRating(data.ratingAvg)}</span>
                <span className="sr-only"> dari 5</span> · {data.ratingCount} ulasan
              </>
            ) : (
              "Belum ada ulasan"
            )}
          </p>
          <Link
            href={`/provider/${encodeURIComponent(data.id)}`}
            className={`inline-block pt-2 text-sm font-medium text-primary hover:underline ${focusRing}`}
          >
            Lihat profil {data.displayName}
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <section aria-labelledby="penyedia-title" className="space-y-4">
      <h2 id="penyedia-title" className={sectionTitleClass}>
        Penyedia jasa
      </h2>
      {content}
    </section>
  );
}
