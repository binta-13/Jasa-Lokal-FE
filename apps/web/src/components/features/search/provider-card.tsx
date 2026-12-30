import Link from "next/link";

import type { PublicProvider } from "@/lib/api/provider-directory";
import { cn } from "@/lib/utils/cn";
import { formatRating } from "@/lib/utils/format";

import { CategoryIcon } from "@/components/features/stall/category-icon";
import { categoryTone } from "@/components/features/stall/category-tone";
import { initials } from "@/components/features/stall/initials";
import { Awning, STALL_BODY, STALL_PANEL } from "@/components/features/stall/stall";

type ProviderCardProps = {
  provider: PublicProvider;
  /** Hasil lama yang masih tampil selagi hasil baru dimuat. */
  stale?: boolean;
};

/**
 * Kartu provider bergaya warung di hasil pencarian. Kartu tidak dibungkus satu link karena
 * kategori di dalamnya juga link.
 */
export function ProviderCard({ provider, stale = false }: ProviderCardProps) {
  const { displayName, city, bio, categories, ratingAvg, ratingCount } = provider;
  const profileHref = `/provider/${encodeURIComponent(provider.id)}`;
  const mainSlug = categories[0]?.slug;
  const monogram = initials(displayName);

  return (
    <li className="group flex min-w-0 flex-col wrap-anywhere">
      <Awning className="motion-safe:transition-transform motion-safe:group-hover:-translate-y-1.5" />
      <div className={cn(STALL_PANEL, categoryTone(mainSlug))}>
        <span aria-hidden="true" className="shrink-0 pb-2 text-5xl leading-none font-extrabold tracking-tighter md:text-6xl">
          {monogram || <CategoryIcon slug={mainSlug ?? ""} className="size-12" />}
        </span>
        {categories.length > 0 && (
          <ul aria-label={`Kategori ${displayName}`} className="flex min-w-0 flex-wrap justify-end gap-x-3">
            {categories.map((category) => (
              <li key={category.id} className="min-w-0">
                {/* Fokus memakai warna teks: cincin merah tidak terlihat di atas panel merah atau hijau. */}
                <Link
                  href={`/cari?category=${encodeURIComponent(category.slug)}`}
                  className="inline-flex min-h-11 items-center rounded-sm text-right text-sm leading-tight font-bold underline-offset-4 hover:underline focus-visible:outline-current"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      {/* Hanya isi yang meredup: teks putih di panel berwarna akan kehilangan kontras. */}
      <div className={cn(STALL_BODY, stale && "opacity-85")}>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="min-w-0 text-xl leading-tight font-extrabold tracking-tight">
            <Link href={profileHref} className="-my-2.5 inline-block rounded-sm py-2.5 hover:text-primary-hover">
              {displayName}
            </Link>
          </h3>
          {ratingCount > 0 && (
            <p className="shrink-0 font-extrabold">
              <span aria-hidden="true" className="text-primary">
                ★{" "}
              </span>
              <span className="sr-only">Rating </span>
              <span>{formatRating(ratingAvg)}</span>
              <span className="sr-only"> dari 5</span>
            </p>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          {city} · <span>{ratingCount > 0 ? `${ratingCount} ulasan` : "Belum ada ulasan"}</span>
        </p>
        {bio && <p className="line-clamp-3 text-sm">{bio}</p>}
        <Link
          href={profileHref}
          className="mt-auto inline-flex min-h-11 items-center self-start rounded-sm text-sm font-bold text-primary-hover underline underline-offset-4"
        >
          Lihat profil <span className="sr-only">{displayName}</span>
        </Link>
      </div>
    </li>
  );
}
