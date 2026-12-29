"use client";

import Link from "next/link";

import { Button, buttonClassName } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/lib/api/auth";
import { useProviderServices } from "@/lib/api/catalog";
import { useMyProvider, type MyProvider } from "@/lib/api/provider";
import { formatRating } from "@/lib/utils/format";

import { ProviderStatusBadge } from "./provider-status-badge";

export function DashboardOverview() {
  const me = useMe();

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-foreground">Halo, {me.data?.name ?? "…"}</h1>
        <p className="text-sm text-muted-foreground">Ringkasan akun dan aktivitas Anda di JasaKita.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card as="section" aria-labelledby="akun-title">
          <CardHeader>
            <CardTitle as="h2" id="akun-title">
              Akun
            </CardTitle>
          </CardHeader>
          <CardContent>
            {me.data && (
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                <dt className="text-muted-foreground">Nama</dt>
                <dd className="text-foreground">{me.data.name}</dd>
                <dt className="text-muted-foreground">Email</dt>
                <dd className="break-all text-foreground">{me.data.email}</dd>
                <dt className="text-muted-foreground">Nomor HP</dt>
                <dd className="text-foreground">{me.data.phone ?? "-"}</dd>
              </dl>
            )}
          </CardContent>
        </Card>

        <ProviderSummaryCard />

        <Card as="section" aria-labelledby="pesanan-title">
          <CardHeader>
            <CardTitle as="h2" id="pesanan-title">
              Pesanan
            </CardTitle>
            <CardDescription>Lihat status dan riwayat pesanan Anda.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Link href="/dashboard/pesanan" className={buttonClassName({ size: "sm" })}>
              Lihat pesanan
            </Link>
            <Link href="/cari" className={buttonClassName({ variant: "outline", size: "sm" })}>
              Cari jasa
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ProviderSummaryCard() {
  const provider = useMyProvider();

  return (
    <Card as="section" aria-labelledby="provider-title">
      <CardHeader>
        <CardTitle as="h2" id="provider-title">
          Provider
        </CardTitle>
      </CardHeader>
      <CardContent>
        {provider.isPending ? (
          <div role="status" aria-busy="true" className="space-y-2">
            <span className="sr-only">Memuat…</span>
            <Skeleton shape="text" className="w-2/3" />
            <Skeleton shape="text" className="w-1/2" />
          </div>
        ) : provider.isError ? (
          <ErrorState error={provider.error} onRetry={() => void provider.refetch()} />
        ) : provider.data ? (
          <ProviderSummary profile={provider.data} />
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Punya keahlian? Daftar jadi provider untuk menawarkan jasa Anda di JasaKita.
            </p>
            <Link href="/dashboard/profil" className={buttonClassName({ size: "sm" })}>
              Jadi provider
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ProviderSummary({ profile }: { profile: MyProvider }) {
  const services = useProviderServices(profile.id);
  const rating = profile.ratingCount > 0 ? `${formatRating(profile.ratingAvg)} (${profile.ratingCount} ulasan)` : "Belum ada ulasan";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-semibold text-foreground">{profile.displayName}</p>
        <ProviderStatusBadge status={profile.verificationStatus} />
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className="text-muted-foreground">Kota</dt>
        <dd className="text-foreground">{profile.city}</dd>
        <dt className="text-muted-foreground">Rating</dt>
        <dd className="text-foreground">{rating}</dd>
        <dt className="text-muted-foreground">Layanan aktif</dt>
        <dd className="text-foreground">
          {services.isPending ? (
            "…"
          ) : services.isError ? (
            <span className="inline-flex flex-wrap items-center gap-2">
              <span className="text-muted-foreground">Gagal memuat</span>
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
      {profile.verificationStatus === "PENDING" && (
        <p className="text-sm text-muted-foreground">
          Profil Anda sedang ditinjau admin.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Link href="/dashboard/layanan" className={buttonClassName({ size: "sm" })}>
          Kelola layanan
        </Link>
        <Link href="/dashboard/profil" className={buttonClassName({ variant: "outline", size: "sm" })}>
          Edit profil
        </Link>
      </div>
    </div>
  );
}
