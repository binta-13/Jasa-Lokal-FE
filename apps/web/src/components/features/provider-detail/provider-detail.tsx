"use client";

import Link from "next/link";
import { notFound } from "next/navigation";

import { CardsSkeleton } from "@/components/features/dashboard/query-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useProviderServices, type CatalogService } from "@/lib/api/catalog";
import { isNotFoundError, useProvider, type PublicProvider } from "@/lib/api/provider-directory";
import { formatRating, formatRupiah } from "@/lib/utils/format";

import { ProviderDetailSkeleton } from "./provider-detail-skeleton";
import { ProviderReviews } from "./provider-reviews";

const headingClass = "text-2xl font-bold text-foreground sm:text-3xl";

/**
 * Profil publik provider beserta layanan aktifnya. Data biasanya sudah di-prefetch di server;
 * bila SSR gagal (bukan 404), query diambil ulang di sini.
 */
export function ProviderDetail({ id }: { id: string }) {
  const provider = useProvider(id);

  if (provider.isPending) return <ProviderDetailSkeleton />;
  if (provider.isError) {
    // 404 dari BE (provider tidak ada atau belum VERIFIED) memakai halaman not-found route.
    if (isNotFoundError(provider.error)) notFound();
    return (
      <div className="space-y-4">
        <h1 className={headingClass}>Profil provider</h1>
        <ErrorState error={provider.error} onRetry={() => void provider.refetch()} />
      </div>
    );
  }

  const data = provider.data;
  return (
    <article aria-labelledby="provider-title" className="space-y-8">
      <ProviderHeader provider={data} />
      {data.bio && (
        <section aria-labelledby="tentang-title" className="space-y-2">
          <h2 id="tentang-title" className="text-lg font-semibold text-foreground">
            Tentang
          </h2>
          <p className="whitespace-pre-line text-foreground">{data.bio}</p>
        </section>
      )}
      {/* id dari URL, sama dengan key prefetch di server. */}
      <ProviderServices providerId={id} />
      <ProviderReviews providerId={id} />
    </article>
  );
}

function ProviderHeader({ provider }: { provider: PublicProvider }) {
  return (
    <header className="space-y-3">
      <h1 id="provider-title" className={headingClass}>
        {provider.displayName}
      </h1>
      <p className="text-muted-foreground">{provider.city}</p>
      <p className="text-sm text-muted-foreground">
        {provider.ratingCount > 0 ? (
          <>
            <span aria-hidden="true" className="text-primary">
              ★{" "}
            </span>
            <span className="font-semibold text-foreground">{formatRating(provider.ratingAvg)}</span>
            <span className="sr-only"> dari 5</span> · {provider.ratingCount} ulasan
          </>
        ) : (
          "Belum ada ulasan"
        )}
      </p>
      {provider.categories.length > 0 && (
        <ul aria-label="Kategori" className="flex flex-wrap gap-1.5">
          {provider.categories.map((category) => (
            <li key={category.id}>
              <Link
                href={`/cari?category=${encodeURIComponent(category.slug)}`}
                className="inline-flex rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground hover:bg-secondary/80 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}

function ProviderServices({ providerId }: { providerId: string }) {
  const services = useProviderServices(providerId);

  let content;
  if (services.isPending) content = <CardsSkeleton count={2} />;
  else if (services.isError) content = <ErrorState error={services.error} onRetry={() => void services.refetch()} />;
  else if (services.data.length === 0)
    content = <EmptyState title="Belum ada layanan" description="Provider ini belum punya layanan aktif." />;
  else
    content = (
      <ul className="grid gap-4 md:grid-cols-2">
        {services.data.map((service) => (
          <ServiceItem key={service.id} service={service} />
        ))}
      </ul>
    );

  return (
    <section aria-labelledby="layanan-title" className="space-y-4">
      <h2 id="layanan-title" className="text-lg font-semibold text-foreground">
        Layanan
      </h2>
      {content}
    </section>
  );
}

// Belum ada tombol pesan: form order menyusul di JK-28. Judul menaut ke detail layanan.
function ServiceItem({ service }: { service: CatalogService }) {
  return (
    <Card as="li" className="flex flex-col">
      <CardHeader>
        <CardTitle>
          <Link
            href={`/layanan/${encodeURIComponent(service.id)}`}
            className="hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            {service.title}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 space-y-2">
        <p className="text-sm text-muted-foreground">{service.description}</p>
        <p className="font-semibold text-foreground">
          {formatRupiah(service.price)}
          {service.priceType === "HOURLY" && <span className="text-sm font-normal text-muted-foreground"> / jam</span>}
        </p>
      </CardContent>
    </Card>
  );
}
