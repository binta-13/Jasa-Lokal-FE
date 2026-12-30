import Link from "next/link";
import type { ReactNode } from "react";

import { initials } from "@/components/features/stall/initials";
import { WideAwning } from "@/components/features/stall/stall";
import { Button, buttonClassName } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useProviderServices } from "@/lib/api/catalog";
import { useOrders } from "@/lib/api/order";
import type { MyProvider, useMyProvider, VerificationStatus } from "@/lib/api/provider";
import { formatRating } from "@/lib/utils/format";

import { describeOrders } from "./order-digest";
import { ProviderStatusBadge } from "./provider-status-badge";

export const PILL = buttonClassName({ variant: "secondary", size: "lg", shape: "pill" });
export const PILL_OUTLINE = buttonClassName({ variant: "outline", size: "lg", shape: "pill" });

const UNVERIFIED: Record<Exclude<VerificationStatus, "VERIFIED">, { title: string; description: string }> = {
  PENDING: { title: "Lapak Anda sedang ditinjau", description: "Profil Anda sedang ditinjau admin." },
  REJECTED: { title: "Pendaftaran provider ditolak", description: "Pendaftaran provider Anda ditolak admin." },
};

/** Papan warung di puncak Ringkasan, memuat h1 halaman untuk semua keadaan. */
export function OverviewBoard({ userName, provider }: { userName: string; provider: ReturnType<typeof useMyProvider> }) {
  const greeting = `Halo, ${userName}`;

  if (provider.isPending) {
    return (
      <Board title={greeting}>
        <div role="status" aria-busy="true" className="space-y-2">
          <span className="sr-only">Memuat…</span>
          <Skeleton shape="text" className="w-2/3" />
          <Skeleton shape="text" className="w-1/2" />
        </div>
      </Board>
    );
  }
  if (provider.isError) {
    return (
      <Board title={greeting}>
        <ErrorState error={provider.error} onRetry={() => void provider.refetch()} />
      </Board>
    );
  }
  if (!provider.data) {
    return (
      <Board title={greeting}>
        <p>Punya keahlian? Daftar jadi provider untuk menawarkan jasa Anda di JasaKita.</p>
        <Link href="/dashboard/profil" className={PILL}>
          Jadi provider
        </Link>
      </Board>
    );
  }

  return <ProviderBoard profile={provider.data} />;
}

function ProviderBoard({ profile }: { profile: MyProvider }) {
  const orders = useOrders("provider", 1);
  const status = profile.verificationStatus;
  // Memuat, gagal, atau hanya ada data lama: tidak ada yang bisa dikatakan tentang pesanan.
  const known = orders.data && !orders.isError ? describeOrders(orders.data) : null;
  const { title, description } =
    status === "VERIFIED"
      ? (known ?? {
          title: profile.displayName,
          description: "Kelola pesanan, layanan, dan jam buka lapak Anda dari sini.",
        })
      : UNVERIFIED[status];

  return (
    <Board title={title} aside={<ProviderIdentity profile={profile} showName={title !== profile.displayName} />}>
      <p>{description}</p>
      <div className="flex flex-wrap gap-2.5">
        {status === "VERIFIED" && (
          <Link href="/dashboard/pesanan-masuk" className={PILL}>
            Pesanan Masuk
          </Link>
        )}
        <Link href="/dashboard/layanan" className={status === "VERIFIED" ? PILL_OUTLINE : PILL}>
          Kelola layanan
        </Link>
        <Link href="/dashboard/profil" className={PILL_OUTLINE}>
          Edit profil
        </Link>
      </div>
    </Board>
  );
}

function Board({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-3xl bg-sun text-sun-foreground">
      {/* Di HP atap digeser ke atas sehingga hanya 44px yang terlihat. */}
      <WideAwning className="-mt-4 md:mt-0" />
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6 px-5 pt-5 pb-6 md:px-10 md:pt-8 md:pb-10">
        <div className="min-w-0 flex-[1_1_24rem] space-y-4 font-medium md:text-lg">
          <h1 className="text-4xl leading-none font-extrabold tracking-tighter text-balance wrap-anywhere md:text-5xl">
            {title}
          </h1>
          {children}
        </div>
        {aside}
      </div>
    </div>
  );
}

function ProviderIdentity({ profile, showName }: { profile: MyProvider; showName: boolean }) {
  const services = useProviderServices(profile.id);

  return (
    <section aria-label="Provider" className="flex max-w-full min-w-0 items-center gap-4">
      <span aria-hidden="true" className="shrink-0 text-5xl leading-none font-extrabold tracking-tighter md:text-7xl">
        {initials(profile.displayName)}
      </span>
      <div className="min-w-0 space-y-1 text-sm">
        {showName && <p className="text-base font-bold wrap-anywhere">{profile.displayName}</p>}
        <ProviderStatusBadge status={profile.verificationStatus} />
        <p className="wrap-anywhere">{profile.city}</p>
        <p>
          {profile.ratingCount > 0
            ? `★ ${formatRating(profile.ratingAvg)} dari ${profile.ratingCount} ulasan`
            : "Belum ada ulasan"}
        </p>
        <dl className="flex flex-wrap items-center gap-x-1.5">
          <dt>Layanan aktif:</dt>
          <dd className="font-bold">
            {services.isPending ? (
              "…"
            ) : services.isError ? (
              <span className="inline-flex flex-wrap items-center gap-2">
                <span>Gagal memuat</span>
                <Button
                  variant="outline"
                  size="sm"
                  aria-label="Coba lagi memuat jumlah layanan"
                  onClick={() => void services.refetch()}
                >
                  Coba lagi
                </Button>
              </span>
            ) : (
              services.data.length
            )}
          </dd>
        </dl>
      </div>
    </section>
  );
}
