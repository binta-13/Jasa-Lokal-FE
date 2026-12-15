import { Skeleton } from "@/components/ui/skeleton";

export function CardsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div role="status" aria-busy="true" className="grid gap-4 md:grid-cols-2">
      <span className="sr-only">Memuat…</span>
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className="h-36" />
      ))}
    </div>
  );
}
