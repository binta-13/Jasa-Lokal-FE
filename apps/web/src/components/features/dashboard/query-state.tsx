import { Skeleton } from "@/components/ui/skeleton";

export function CardsSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div aria-busy="true" aria-label="Memuat" className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: count }, (_, index) => (
        <Skeleton key={index} className="h-36" />
      ))}
    </div>
  );
}
