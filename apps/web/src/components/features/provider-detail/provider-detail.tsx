"use client";

import Link from "next/link";
import { notFound } from "next/navigation";

import { CardsSkeleton } from "@/components/features/dashboard/query-state";
import { CategoryIcon } from "@/components/features/stall/category-icon";
import { categoryTone, FALLBACK_TONE } from "@/components/features/stall/category-tone";
import { initials } from "@/components/features/stall/initials";
import { EmptyState } from "@/components/ui/empty-state";
import { ErrorState } from "@/components/ui/error-state";
import { useProviderServices, type CatalogService } from "@/lib/api/catalog";
import { isNotFoundError, useProvider, type PublicProvider } from "@/lib/api/provider-directory";
import { formatRating, formatRupiah } from "@/lib/utils/format";

import { ProviderDetailSkeleton } from "./provider-detail-skeleton";
import { PROFILE_BODY, ProviderFront, SECTION_TITLE } from "./provider-front";
import { ProviderReviews } from "./provider-reviews";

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
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-10 sm:px-6 md:py-16">
        <h1 className="text-3xl leading-tight font-extrabold tracking-tighter md:text-5xl">Profil provider</h1>
        <ErrorState error={provider.error} onRetry={() => void provider.refetch()} />
      </div>
    );
  }

  const data = provider.data;
  return (
    <article aria-labelledby="provider-title">
      <ProviderHeader provider={data} />
      <div className={PROFILE_BODY}>
        {data.bio && (
          <section aria-labelledby="tentang-title" className="grid gap-x-12 gap-y-2 md:grid-cols-[1fr_3fr]">
            <h2 id="tentang-title" className={SECTION_TITLE}>
              Tentang
            </h2>
            <p className="min-w-0 whitespace-pre-line wrap-anywhere md:text-xl">{data.bio}</p>
          </section>
        )}
        {/* id dari URL, sama dengan key prefetch di server. */}
        <ProviderServices providerId={id} />
        <ProviderReviews providerId={id} />
      </div>
    </article>
  );
}

function ProviderHeader({ provider }: { provider: PublicProvider }) {
  const { displayName, city, categories, ratingAvg, ratingCount } = provider;
  const mainSlug = categories[0]?.slug;
  const tone = categoryTone(mainSlug);

  return (
    // Warna cadangan sama dengan latar langit, jadi papannya dibuat putih.
    <ProviderFront tone={tone === FALLBACK_TONE ? "bg-background text-foreground" : tone}>
      <span aria-hidden="true" className="shrink-0 text-8xl leading-[0.78] font-extrabold tracking-tighter md:text-[10.5rem]">
        {initials(displayName) || <CategoryIcon slug={mainSlug ?? ""} className="size-18 md:size-32" />}
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        <h1 id="provider-title" className="text-4xl leading-none font-extrabold tracking-tighter wrap-anywhere md:text-6xl">
          {displayName}
        </h1>
        <p className="font-semibold wrap-anywhere md:text-lg">
          {city.trim() && (
            <>
              <span>{city}</span> ·{" "}
            </>
          )}
          {ratingCount > 0 ? (
            <>
              <span aria-hidden="true">★ </span>
              <span>{formatRating(ratingAvg)}</span>
              <span className="sr-only"> dari 5,</span> dari {ratingCount} ulasan
            </>
          ) : (
            <span>Belum ada ulasan</span>
          )}
        </p>
        {categories.length > 0 && (
          <ul aria-label="Kategori" className="flex flex-wrap gap-2 pt-1">
            {categories.map((category) => (
              <li key={category.id} className="min-w-0">
                {/* Jarak putih di cincin fokus: merah saja tidak terlihat di papan merah. */}
                <Link
                  href={`/cari?category=${encodeURIComponent(category.slug)}`}
                  className="inline-flex min-h-11 items-center rounded-full bg-secondary px-4.5 py-1 text-sm font-bold text-secondary-foreground underline-offset-4 ring-offset-background hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </ProviderFront>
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
      <ul>
        {services.data.map((service) => (
          <ServiceItem key={service.id} service={service} />
        ))}
      </ul>
    );

  return (
    <section
      aria-labelledby="layanan-title"
      className="space-y-4.5 rounded-3xl bg-inverse px-5 py-6 text-inverse-foreground md:rounded-4xl md:px-12 md:py-11"
    >
      <h2 id="layanan-title" className={SECTION_TITLE}>
        Layanan dan harga
      </h2>
      {content}
    </section>
  );
}

/** Baris papan harga. Tautan di judul melebar ke seluruh baris; pemesanan ada di halaman detail layanan. */
function ServiceItem({ service }: { service: CatalogService }) {
  return (
    <li className="group relative flex flex-col gap-x-8 gap-y-1 border-t-2 border-dashed border-muted-foreground py-4.5 last:pb-0 md:flex-row md:items-baseline md:justify-between md:py-6">
      <div className="min-w-0 space-y-1 wrap-anywhere">
        <h3 className="text-xl leading-tight font-extrabold tracking-tight md:text-2xl">
          <Link
            href={`/layanan/${encodeURIComponent(service.id)}`}
            className="rounded-sm group-hover:text-sun after:absolute after:inset-0 focus-visible:outline-sun"
          >
            {service.title}
          </Link>
        </h3>
        <p className="text-sm text-inverse-muted">{service.description}</p>
      </div>
      <p className="shrink-0 text-2xl leading-tight font-extrabold tracking-tight text-sun md:text-4xl">
        {formatRupiah(service.price)}
        {service.priceType === "HOURLY" && (
          <span className="ml-1 text-sm font-bold tracking-normal text-inverse-muted"> per jam</span>
        )}
      </p>
    </li>
  );
}
