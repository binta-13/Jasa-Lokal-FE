import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

// Map, bukan objek biasa: slug dari URL seperti "constructor" tidak boleh cocok dengan prototype.
const icons = new Map<string, ReactNode>([
  ["kebersihan-rumah", <path key="i" d="M62 14 44 50M34 46l24 12-6 26H22ZM34 84l4-16M44 84l3-12" />],
  ["servis-ac", <path key="i" d="M14 26h72v28H14ZM26 42h30M30 66c0 8-6 8-6 16M50 66c0 8-6 8-6 16M70 66c0 8-6 8-6 16" />],
  ["perbaikan-rumah", <path key="i" d="M22 24h44v16H22ZM66 32h12v16H48v12M42 60h12v24H42Z" />],
  ["elektronik", <path key="i" d="M14 24h72v46H14ZM36 84h28M36 12l14 12 14-12" />],
  ["pindahan", <path key="i" d="M10 30h48v36H10ZM58 42h18l14 14v10H58M19 70a9 9 0 1 0 18 0 9 9 0 1 0-18 0M63 70a9 9 0 1 0 18 0 9 9 0 1 0-18 0" />],
  ["taman", <path key="i" d="M50 88V48M50 60C26 60 20 42 20 28c18 0 30 10 30 32ZM50 50c0-20 12-32 30-34 2 20-8 34-30 34Z" />],
]);
const fallback = <path d="M16 16h28v28H16ZM56 16h28v28H56ZM16 56h28v28H16ZM56 56h28v28H56Z" />;

/** Ikon kategori berdasarkan slug, dengan ikon umum untuk slug yang tidak dikenal. */
export function CategoryIcon({ slug, className }: { slug: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth="8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-6 shrink-0", className)}
    >
      {icons.get(slug) ?? fallback}
    </svg>
  );
}
