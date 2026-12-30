import Link from "next/link";

/** Pil kategori yang menaut ke hasil pencarian. */
export function CategoryPill({ name, slug }: { name: string; slug: string }) {
  return (
    // Jarak putih di cincin fokus: merah saja tidak terlihat di papan merah.
    <Link
      href={`/cari?category=${encodeURIComponent(slug)}`}
      className="inline-flex min-h-11 items-center rounded-full bg-secondary px-4.5 py-1 text-sm font-bold text-secondary-foreground underline-offset-4 ring-offset-background hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      {name}
    </Link>
  );
}
