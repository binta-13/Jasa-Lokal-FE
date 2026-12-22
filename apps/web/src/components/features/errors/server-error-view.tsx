"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { Button, buttonClassName } from "@/components/ui/button";

export type ServerErrorViewProps = {
  error: Error & { digest?: string };
  /** `reset` dari error boundary Next.js. */
  reset: () => void;
  backHref?: string;
  backLabel?: string;
};

/**
 * Tampilan 500 bersama untuk `error.tsx` dan `global-error.tsx`.
 * Pesan asli error tidak ditampilkan: di produksi isinya disamarkan Next.js dan bisa membingungkan.
 */
export function ServerErrorView({ error, reset, backHref = "/", backLabel = "Ke beranda" }: ServerErrorViewProps) {
  const router = useRouter();
  const [isRetrying, startTransition] = useTransition();

  // reset() saja hanya merender ulang di klien; refresh() mengambil ulang Server Component yang gagal.
  const onRetry = () => {
    startTransition(() => {
      router.refresh();
      reset();
    });
  };

  return (
    <div role="alert" className="space-y-4">
      <p className="text-sm font-semibold text-primary">Error 500</p>
      <h1 className="text-2xl font-bold text-foreground sm:text-3xl">Terjadi kesalahan</h1>
      <p className="text-muted-foreground">
        Halaman ini gagal dimuat. Coba lagi sebentar lagi; jika masih gagal, kembali ke halaman sebelumnya.
      </p>
      {error.digest && (
        <p className="text-sm text-muted-foreground">
          Kode referensi: <code className="font-mono text-foreground">{error.digest}</code>
        </p>
      )}
      <div className="flex flex-wrap gap-2 pt-2">
        <Button onClick={onRetry} loading={isRetrying}>
          Coba lagi
        </Button>
        <Link href={backHref} className={buttonClassName({ variant: "outline" })}>
          {backLabel}
        </Link>
      </div>
    </div>
  );
}
