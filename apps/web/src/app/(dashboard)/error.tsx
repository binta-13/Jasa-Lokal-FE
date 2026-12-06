"use client";

import { ServerErrorView, type ServerErrorViewProps } from "@/components/features/errors/server-error-view";

/** Error di halaman dashboard: sidebar dan header dashboard tetap tampil. */
export default function DashboardError({ error, reset }: Pick<ServerErrorViewProps, "error" | "reset">) {
  return (
    <div className="max-w-2xl py-6">
      <ServerErrorView error={error} reset={reset} backHref="/dashboard" backLabel="Ke dashboard" />
    </div>
  );
}
