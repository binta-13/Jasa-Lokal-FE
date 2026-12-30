"use client";

import { useState, type ReactNode } from "react";

import { ProviderStatusBadge } from "@/components/features/dashboard/provider-status-badge";
import { CardsSkeleton } from "@/components/features/dashboard/query-state";
import { PageHeading } from "@/components/layout/page-heading";
import { ErrorState } from "@/components/ui/error-state";
import { useCategories } from "@/lib/api/catalog";
import { useMyProvider, type MyProvider } from "@/lib/api/provider";

import { AvailabilityForm } from "./availability-form";
import { CategoryForm } from "./category-form";
import { ProviderProfileForm } from "./provider-profile-form";
import type { ProviderProfileFormValues } from "./provider-schemas";
import { StallPreview } from "./stall-preview";

const EDITOR = "grid max-w-3xl gap-10 xl:max-w-6xl xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start xl:gap-12";

export function ProviderProfilePage() {
  const provider = useMyProvider();

  // Halaman tetap punya h1 saat memuat dan gagal.
  if (provider.isPending || provider.isError) {
    return (
      <div className="max-w-3xl space-y-6">
        <PageHeading title="Profil Provider" />
        {provider.isPending ? (
          <CardsSkeleton gridClassName="grid gap-4" />
        ) : (
          <ErrorState error={provider.error} onRetry={() => void provider.refetch()} />
        )}
      </div>
    );
  }

  return provider.data ? <ProfileEditor profile={provider.data} /> : <Registration />;
}

function Registration() {
  const [draft, setDraft] = useState<ProviderProfileFormValues>({ displayName: "", city: "", bio: "" });

  return (
    <div className="space-y-8">
      <PageHeading
        title="Jadi Provider"
        description="Isi profil singkat. Admin akan memverifikasi sebelum profil Anda tampil di halaman publik."
      />
      <div className={EDITOR}>
        <StallPreview draft={draft} categories={[]} unsaved={Object.values(draft).some(Boolean)} />
        <ProviderProfileForm onDraftChange={setDraft} />
      </div>
    </div>
  );
}

function ProfileEditor({ profile }: { profile: MyProvider }) {
  const saved = { displayName: profile.displayName, city: profile.city, bio: profile.bio ?? "" };
  const [draft, setDraft] = useState<ProviderProfileFormValues>(saved);
  // Null selama form kategori belum tampil: pratinjau memakai kategori tersimpan.
  const [categoryIds, setCategoryIds] = useState<string[] | null>(null);
  const catalog = useCategories();

  const known = new Map([...profile.categories, ...(catalog.data ?? [])].map((category) => [category.id, category]));
  const categories = categoryIds ? categoryIds.flatMap((id) => known.get(id) ?? []) : profile.categories;
  const savedIds = new Set(profile.categories.map(({ id }) => id));
  const unsaved =
    draft.displayName !== saved.displayName ||
    draft.city !== saved.city ||
    draft.bio !== saved.bio ||
    (categoryIds !== null && (categoryIds.length !== savedIds.size || categoryIds.some((id) => !savedIds.has(id))));

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <PageHeading title="Profil Provider" description="Atur profil, kategori, dan jam buka lapak Anda." />
        <ProviderStatusBadge status={profile.verificationStatus} />
        {profile.verificationStatus === "REJECTED" && (
          <p role="status" className="text-sm text-destructive">
            Pendaftaran provider Anda ditolak admin.
          </p>
        )}
      </div>
      <div className={EDITOR}>
        <StallPreview draft={draft} categories={categories} profile={profile} unsaved={unsaved} />
        <div className="min-w-0 space-y-10">
          <Section id="profil-title" title="Data profil">
            <ProviderProfileForm profile={profile} onDraftChange={setDraft} />
          </Section>
          <Section
            id="kategori-title"
            title="Kategori"
            description="Jenis jasa Anda, dipakai customer untuk menyaring hasil pencarian."
          >
            <CategoryForm saved={profile.categories} onDraftChange={setCategoryIds} />
          </Section>
          <Section
            id="jadwal-title"
            title="Jadwal ketersediaan"
            description="Hari dan jam Anda menerima pesanan. Satu hari boleh punya beberapa rentang jam."
          >
            <AvailabilityForm slots={profile.availability} />
          </Section>
        </div>
      </div>
    </div>
  );
}

type SectionProps = { id: string; title: string; description?: string; children: ReactNode };

function Section({ id, title, description, children }: SectionProps) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <div className="space-y-1">
        <h2 id={id} className="text-xl leading-tight font-extrabold tracking-tight">
          {title}
        </h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}
