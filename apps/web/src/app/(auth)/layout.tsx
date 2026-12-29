import Link from "next/link";
import type { ReactNode } from "react";

import { SkipLink } from "@/components/layout/skip-link";

/** Layout ringkas untuk login dan register: tanpa navbar penuh agar fokus ke form. */
export default function AuthLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <SkipLink />
      <header className="border-b bg-background">
        <div className="mx-auto flex h-16 max-w-6xl items-center px-4 sm:px-6">
          <Link href="/" className="rounded-md text-lg font-bold text-foreground">
            Jasa<span className="text-primary">Kita</span>
          </Link>
        </div>
      </header>
      <main id="konten" tabIndex={-1} className="flex flex-1 items-center justify-center px-4 py-10 focus:outline-hidden">
        {children}
      </main>
    </div>
  );
}
