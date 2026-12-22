import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { PublicProvider } from "@/lib/api/provider-directory";
import { formatRating } from "@/lib/utils/format";

/**
 * Kartu provider di hasil pencarian. Judul adalah link ke profil publik; kartu tidak dibungkus
 * satu link karena chip kategori di dalamnya juga link.
 */
export function ProviderCard({ provider }: { provider: PublicProvider }) {
  const hasRating = provider.ratingCount > 0;

  return (
    <Card as="li" className="flex flex-col">
      <CardHeader className="space-y-1">
        <CardTitle>
          <Link
            href={`/provider/${encodeURIComponent(provider.id)}`}
            className="rounded-sm hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {provider.displayName}
          </Link>
        </CardTitle>
        <p className="text-sm text-muted-foreground">{provider.city}</p>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        {provider.bio && <p className="line-clamp-3 text-sm text-foreground">{provider.bio}</p>}
        {provider.categories.length > 0 && (
          <ul aria-label={`Kategori ${provider.displayName}`} className="flex flex-wrap gap-1.5">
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
        <p className="mt-auto text-sm text-muted-foreground">
          {hasRating ? (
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
      </CardContent>
    </Card>
  );
}
