import { CategoryIcon } from "@/components/features/stall/category-icon";
import { categoryTone } from "@/components/features/stall/category-tone";
import { initials } from "@/components/features/stall/initials";
import { Awning, STALL_BODY, STALL_PANEL } from "@/components/features/stall/stall";
import type { VerificationStatus } from "@/lib/api/provider";
import type { ProviderCategory } from "@/lib/api/provider-directory";
import { cn } from "@/lib/utils/cn";
import { formatRating } from "@/lib/utils/format";

import type { ProviderProfileFormValues } from "./provider-schemas";

const HIDDEN_REASON: Record<VerificationStatus, string | null> = {
  PENDING: "Lapak Anda belum tampil di pencarian karena masih ditinjau admin.",
  REJECTED: "Lapak Anda tidak tampil di pencarian karena pendaftaran ditolak.",
  VERIFIED: null,
};

type StallPreviewProps = {
  draft: ProviderProfileFormValues;
  categories: ProviderCategory[];
  /** Kosong bila pengguna belum mendaftar. */
  profile?: { verificationStatus: VerificationStatus; ratingAvg: number; ratingCount: number };
  unsaved: boolean;
};

/**
 * Kartu provider seperti di /cari, dari isian yang belum disimpan. Tanpa tautan: profil publik
 * provider yang belum terverifikasi menghasilkan 404. Sengaja bukan live region, agar screen
 * reader tidak membacakannya ulang setiap mengetik.
 */
export function StallPreview({ draft, categories, profile, unsaved }: StallPreviewProps) {
  // Urutan BE: abjad menurut nama. Yang pertama menentukan warna panel.
  const sorted = [...categories].sort((a, b) => a.name.localeCompare(b.name));
  const mainSlug = sorted[0]?.slug;
  const bio = draft.bio.trim();
  const hiddenReason = profile && HIDDEN_REASON[profile.verificationStatus];

  return (
    <section aria-labelledby="pratinjau-title" className="max-w-md min-w-0 space-y-4 wrap-anywhere xl:order-last xl:max-w-none">
      <h2 id="pratinjau-title" className="text-xl leading-tight font-extrabold tracking-tight">
        Lapak Anda di hasil pencarian
      </h2>
      <div>
        <Awning />
        <div className={cn(STALL_PANEL, categoryTone(mainSlug))}>
          <span aria-hidden="true" className="shrink-0 pb-2 text-5xl leading-none font-extrabold tracking-tighter md:text-6xl">
            {initials(draft.displayName) || <CategoryIcon slug={mainSlug ?? ""} className="size-12" />}
          </span>
          {sorted.length > 0 && (
            <ul aria-label="Kategori di pratinjau" className="flex min-w-0 flex-wrap justify-end gap-x-3">
              {sorted.map(({ id, name }) => (
                <li key={id} className="flex min-h-11 min-w-0 items-center text-right text-sm leading-tight font-bold">
                  {name}
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={cn(STALL_BODY, "bg-background")}>
          <div className="flex items-baseline justify-between gap-3">
            <p className="min-w-0 text-xl leading-tight font-extrabold tracking-tight">
              {draft.displayName.trim() || "Nama tampilan"}
            </p>
            {profile && profile.ratingCount > 0 && (
              <p className="shrink-0 font-extrabold">
                <span aria-hidden="true" className="text-primary">
                  ★{" "}
                </span>
                <span className="sr-only">Rating </span>
                {formatRating(profile.ratingAvg)}
              </p>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            {draft.city.trim() || "Kota"} · {profile?.ratingCount ? `${profile.ratingCount} ulasan` : "Belum ada ulasan"}
          </p>
          {bio && <p className="line-clamp-3 text-sm">{bio}</p>}
        </div>
      </div>
      <div className="space-y-1 text-sm text-muted-foreground">
        {unsaved && <p>Pratinjau ini memuat isian yang belum disimpan.</p>}
        {hiddenReason && <p>{hiddenReason}</p>}
      </div>
    </section>
  );
}
