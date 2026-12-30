"use client";

import { ProviderStatusBadge } from "@/components/features/dashboard/provider-status-badge";
import { CardsSkeleton } from "@/components/features/dashboard/query-state";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErrorState } from "@/components/ui/error-state";
import { useMyProvider } from "@/lib/api/provider";

import { AvailabilityForm } from "./availability-form";
import { CategoryForm } from "./category-form";
import { ProviderProfileForm } from "./provider-profile-form";

export function ProviderProfilePage() {
  const provider = useMyProvider();

  // Halaman tetap punya h1 saat memuat dan gagal.
  if (provider.isPending || provider.isError) {
    return (
      <div className="max-w-3xl space-y-6">
        <h1 className="text-2xl font-bold text-foreground">Profil Provider</h1>
        {provider.isPending ? (
          <CardsSkeleton />
        ) : (
          <ErrorState error={provider.error} onRetry={() => void provider.refetch()} />
        )}
      </div>
    );
  }

  const profile = provider.data;

  if (!profile) {
    return (
      <div className="max-w-2xl space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-foreground">Jadi Provider</h1>
          <p className="text-sm text-muted-foreground">
            Isi profil singkat. Admin akan memverifikasi sebelum profil Anda tampil di halaman publik.
          </p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <ProviderProfileForm />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold text-foreground">Profil Provider</h1>
        <ProviderStatusBadge status={profile.verificationStatus} />
      </div>
      {profile.verificationStatus === "REJECTED" && (
        <p role="status" className="text-sm text-destructive">
          Pendaftaran provider Anda ditolak admin.
        </p>
      )}

      <Card as="section" aria-labelledby="profil-title">
        <CardHeader>
          <CardTitle as="h2" id="profil-title">
            Data profil
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ProviderProfileForm profile={profile} />
        </CardContent>
      </Card>

      <Card as="section" aria-labelledby="kategori-title">
        <CardHeader>
          <CardTitle as="h2" id="kategori-title">
            Kategori
          </CardTitle>
          <CardDescription>Jenis jasa Anda, dipakai customer untuk menyaring hasil pencarian.</CardDescription>
        </CardHeader>
        <CardContent>
          <CategoryForm saved={profile.categories} />
        </CardContent>
      </Card>

      <Card as="section" aria-labelledby="jadwal-title">
        <CardHeader>
          <CardTitle as="h2" id="jadwal-title">
            Jadwal ketersediaan
          </CardTitle>
          <CardDescription>Hari dan jam Anda menerima pesanan. Satu hari boleh punya beberapa rentang jam.</CardDescription>
        </CardHeader>
        <CardContent>
          <AvailabilityForm slots={profile.availability} />
        </CardContent>
      </Card>
    </div>
  );
}
