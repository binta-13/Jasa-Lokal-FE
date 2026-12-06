"use client";

import { ServerErrorView, type ServerErrorViewProps } from "@/components/features/errors/server-error-view";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SkipLink } from "@/components/layout/skip-link";

/**
 * Cadangan untuk error yang tidak tertangkap error.tsx grup: error di layout grup itu sendiri,
 * dan seluruh grup (auth) yang tidak punya error.tsx sendiri.
 * Error di root layout ditangani global-error.tsx.
 */
export default function RootError({ error, reset }: Pick<ServerErrorViewProps, "error" | "reset">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SkipLink />
      <SiteHeader />
      <main id="konten" tabIndex={-1} className="flex-1 focus:outline-hidden">
        <div className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6">
          <ServerErrorView error={error} reset={reset} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
