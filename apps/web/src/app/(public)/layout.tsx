import type { ReactNode } from "react";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SkipLink } from "@/components/layout/skip-link";

export default function PublicLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <SiteHeader />
      {/* tabIndex -1 agar skip link memindahkan fokus ke konten. */}
      <main id="konten" tabIndex={-1} className="flex-1 focus:outline-hidden">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
