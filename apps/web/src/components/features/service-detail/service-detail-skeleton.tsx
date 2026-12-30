import { PROFILE_BODY } from "@/components/features/provider-detail/provider-front";
import { Skeleton } from "@/components/ui/skeleton";

import { ServiceHero } from "./service-hero";

/** Placeholder detail layanan saat SSR gagal dan client sedang memuat ulang. */
export function ServiceDetailSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Memuat detail layanan…</span>
      <ServiceHero
        heading={
          <>
            <Skeleton shape="circle" className="h-11 w-28" />
            <Skeleton className="h-12 w-full max-w-sm md:h-20" />
          </>
        }
        price={<Skeleton className="h-24 w-60 md:h-36 md:w-90" />}
        action={<Skeleton shape="circle" className="h-12 w-full md:w-44" />}
      />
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
