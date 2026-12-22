import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder detail layanan saat SSR gagal dan client sedang memuat ulang. */
export function ServiceDetailSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-8">
      <span className="sr-only">Memuat detail layanan…</span>
      <div className="space-y-3">
        <Skeleton shape="circle" className="h-6 w-24" />
        <Skeleton className="h-9 w-2/3 max-w-sm" />
        <Skeleton className="h-8 w-40" />
      </div>
      <div className="space-y-2">
        <Skeleton shape="text" className="w-full" />
        <Skeleton shape="text" className="w-5/6" />
      </div>
      <Skeleton className="h-10 w-40" />
      <Skeleton className="h-32" />
    </div>
  );
}
