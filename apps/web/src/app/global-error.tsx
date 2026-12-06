"use client";

import { ServerErrorView, type ServerErrorViewProps } from "@/components/features/errors/server-error-view";
import "@/styles/globals.css";

/**
 * Error di root layout. Menggantikan root layout sepenuhnya, jadi harus merender <html> dan <body>
 * sendiri, tanpa Providers dan font. Hanya tampil di build produksi; mode dev memakai overlay Next.js.
 */
export default function GlobalError({ error, reset }: Pick<ServerErrorViewProps, "error" | "reset">) {
  return (
    <html lang="id">
      <head>
        <title>Terjadi kesalahan | JasaKita</title>
        <meta name="robots" content="noindex" />
      </head>
      <body className="min-h-dvh font-sans antialiased">
        <main className="mx-auto w-full max-w-4xl px-4 py-16 sm:px-6">
          <ServerErrorView error={error} reset={reset} />
        </main>
      </body>
    </html>
  );
}
