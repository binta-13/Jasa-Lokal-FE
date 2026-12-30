import Link from "next/link";
import type { ReactNode } from "react";

/** Tautan kembali di atas judul halaman. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center rounded-sm text-sm font-bold underline underline-offset-4 hover:text-accent-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
    >
      {children}
    </Link>
  );
}
