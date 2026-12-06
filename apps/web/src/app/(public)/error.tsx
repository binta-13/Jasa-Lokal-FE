"use client";

import { ServerErrorView, type ServerErrorViewProps } from "@/components/features/errors/server-error-view";

/** Error di halaman publik: header dan footer dari layout (public) tetap tampil. */
export default function PublicError({ error, reset }: Pick<ServerErrorViewProps, "error" | "reset">) {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6">
      <ServerErrorView error={error} reset={reset} />
    </div>
  );
}
