import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder profil provider. Dipakai `loading.tsx` (streaming SSR) dan saat query masih berjalan. */
export function ProviderDetailSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-8">
      <span className="sr-only">Memuat profil provider…</span>
      <div className="space-y-3">
        <Skeleton className="h-9 w-2/3 max-w-sm" />
        <Skeleton shape="text" className="w-32" />
        <Skeleton shape="text" className="w-40" />
        <div className="flex gap-1.5">
          <Skeleton shape="circle" className="h-6 w-24" />
          <Skeleton shape="circle" className="h-6 w-20" />
        </div>
      </div>
      <div className="space-y-2">
        <Skeleton shape="text" className="w-full" />
        <Skeleton shape="text" className="w-5/6" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-36" />
        <Skeleton className="h-36" />
      </div>
    </div>
  );
}
