import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const RESULTS_GRID = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";

/** Kerangka hasil pencarian: susunannya mengikuti ProviderCard agar halaman tidak melompat saat data tiba. */
export function SearchSkeleton({ count = 6 }: { count?: number }) {
  return (
    // Status memuat sudah diumumkan region live di ProviderSearch.
    <div aria-hidden="true" className="space-y-4">
      <Skeleton shape="text" className="h-7 w-52" />
      <div className={RESULTS_GRID}>
        {Array.from({ length: count }, (_, index) => (
          <Card key={index} className="flex flex-col">
            <CardHeader className="space-y-1">
              <Skeleton shape="text" className="h-5.5 w-2/3" />
              <Skeleton shape="text" className="h-5 w-1/3" />
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton shape="circle" className="h-6.25 w-24" />
              <Skeleton shape="text" className="h-5 w-28" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
