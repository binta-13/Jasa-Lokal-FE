import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils/cn";

import { Awning, STALL_BODY, STALL_PANEL } from "@/components/features/stall/stall";

// Jarak antarkolom menyisakan ruang untuk atap yang lebih lebar dari kartunya.
export const RESULTS_GRID = "grid grid-cols-1 gap-x-7 gap-y-9 sm:grid-cols-2 lg:grid-cols-3";

/** Kerangka hasil pencarian: susunannya mengikuti ProviderCard agar halaman tidak melompat saat data tiba. */
export function SearchSkeleton({ count = 6 }: { count?: number }) {
  return (
    // Status memuat sudah diumumkan region live di ProviderSearch.
    <div aria-hidden="true" className="space-y-4">
      <Skeleton shape="text" className="h-7 w-52" />
      <div className={RESULTS_GRID}>
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="flex flex-col">
            <Awning />
            <div className={cn(STALL_PANEL, "bg-muted")} />
            <div className={STALL_BODY}>
              <Skeleton shape="text" className="h-6.25 w-2/3" />
              <Skeleton shape="text" className="h-5 w-1/2" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-11 w-24" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
