import { Skeleton } from "@/components/ui/skeleton";

type CardsSkeletonProps = {
  count?: number;
  /** Susunan kolom, bila daftar yang dimuat tidak memakai dua kolom bawaan. */
  gridClassName?: string;
};

export function CardsSkeleton({ count = 2, gridClassName = "grid gap-4 md:grid-cols-2" }: CardsSkeletonProps) {
  return (
    <div role="status" aria-busy="true" className={gridClassName}>
      <span className="sr-only">Memuat…</span>
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className="h-36" />
      ))}
    </div>
  );
}
