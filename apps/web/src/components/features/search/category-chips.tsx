"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import type { ProviderCategoryOption, ProviderFilters } from "@/lib/api/provider-directory";
import { cn } from "@/lib/utils/cn";

import { CategoryIcon } from "@/components/features/stall/category-icon";
import { searchHref } from "./search-href";

type Chip = { slug: string; label: string };

/** Slug dari URL yang tidak ada di daftar (link lama, atau daftar gagal dimuat) tetap tampil agar bisa dilepas. */
function toChips(categories: ProviderCategoryOption[] | undefined, active: string | undefined): Chip[] {
  const chips = (categories ?? []).map(({ slug, name, providerCount }) => ({ slug, label: `${name} (${providerCount})` }));
  if (active && !chips.some((chip) => chip.slug === active)) chips.unshift({ slug: active, label: active });
  return chips;
}

/** Menggeser deretan (bukan halaman) agar chip berada di tengah. */
function centerChip(link: Element | null | undefined) {
  const chip = link?.closest("li");
  const list = chip?.parentElement;
  if (chip && list) list.scrollLeft = chip.offsetLeft - (list.clientWidth - chip.offsetWidth) / 2;
}

type CategoryChipsProps = {
  filters: ProviderFilters;
  /** `undefined` selama daftar dimuat atau bila gagal. */
  categories: ProviderCategoryOption[] | undefined;
  loading: boolean;
};

/**
 * Filter kategori berupa link: memilih atau melepas langsung mengubah URL, filter lain tetap,
 * dan hasil kembali ke halaman 1.
 */
export function CategoryChips({ filters, categories, loading }: CategoryChipsProps) {
  const active = filters.category;
  const listRef = useRef<HTMLUListElement>(null);

  // Di HP deretan chip digeser mendatar: pastikan chip aktif terlihat, mis. dari link beranda.
  useEffect(() => {
    centerChip(listRef.current?.querySelector("[aria-current]"));
  }, [active, categories]);

  const chips = toChips(categories, active);
  if (chips.length === 0 && !loading) return null;

  return (
    <nav aria-label="Kategori" className="-mx-4 sm:-mx-6 md:mx-0">
      <ul
        ref={listRef}
        // Hanya fokus keyboard: menggeser saat ditekan bisa membuat ketukan meleset.
        onFocus={(event) => event.target.matches(":focus-visible") && centerChip(event.target)}
        className="relative flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:px-6 md:flex-wrap md:overflow-visible md:px-0"
      >
        {chips.map(({ slug, label }) => {
          const isActive = slug === active;
          return (
            <li key={slug} className="shrink-0">
              <Link
                href={searchHref({ ...filters, category: isActive ? undefined : slug, page: 1 })}
                scroll={false}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "inline-flex min-h-12 items-center gap-2 rounded-full border-2 pr-5 pl-3.5 text-sm font-bold transition-colors",
                  isActive
                    ? "border-secondary bg-secondary text-secondary-foreground hover:bg-secondary/80"
                    : "border-input bg-background text-foreground hover:border-foreground",
                )}
              >
                <CategoryIcon slug={slug} />
                {label}
                {isActive && (
                  <>
                    <span className="sr-only">, hapus filter</span>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      className="size-4 shrink-0"
                    >
                      <path d="M18 6 6 18M6 6l12 12" />
                    </svg>
                  </>
                )}
              </Link>
            </li>
          );
        })}
        {loading &&
          [0, 1, 2].map((index) => (
            <li key={index} aria-hidden="true" className="shrink-0">
              <Skeleton shape="circle" className="h-12 w-36" />
            </li>
          ))}
      </ul>
    </nav>
  );
}
