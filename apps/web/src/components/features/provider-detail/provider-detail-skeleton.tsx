import { Skeleton } from "@/components/ui/skeleton";

import { PROFILE_BODY, ProviderFront } from "./provider-front";

/** Placeholder profil provider saat SSR gagal dan client memuat ulang. Susunannya mengikuti ProviderDetail. */
export function ProviderDetailSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Memuat profil provider…</span>
      <ProviderFront tone="bg-background">
        <Skeleton className="size-18 md:size-32" />
        <div className="flex-1 space-y-3">
          <Skeleton className="h-10 w-2/3 max-w-sm md:h-16" />
          <Skeleton shape="text" className="w-40" />
          <Skeleton shape="circle" className="h-11 w-28" />
        </div>
      </ProviderFront>
      <div className={PROFILE_BODY}>
        <div className="space-y-2">
          <Skeleton shape="text" className="w-full" />
          <Skeleton shape="text" className="w-5/6" />
        </div>
        <Skeleton className="h-72" />
      </div>
    </div>
  );
}
