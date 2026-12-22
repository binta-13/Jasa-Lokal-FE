"use client";

import type { ReactNode } from "react";

import { ErrorState } from "@/components/ui/error-state";
import { useMe } from "@/lib/api/auth";
import { ApiError } from "@/lib/api/client";

import { CardsSkeleton } from "./query-state";

/**
 * Proteksi halaman dasbor di sisi klien. Sesi dicek lewat GET /auth/me; bila access token
 * kedaluwarsa atau belum ada di memori (setelah reload), client API me-refresh sekali dengan
 * refresh token tersimpan, dan bila sesi habis mengarahkan ke /login.
 * Ini hanya UX: kontrol akses sebenarnya tetap di BE.
 */
export function SessionGate({ children }: { children: ReactNode }) {
  const me = useMe();

  if (me.isPending) return <CardsSkeleton />;

  if (me.isError) {
    if (me.error instanceof ApiError && me.error.status === 401) {
      return <p className="text-sm text-muted-foreground">Sesi berakhir. Mengalihkan ke halaman masuk…</p>;
    }
    return <ErrorState error={me.error} onRetry={() => void me.refetch()} />;
  }

  return children;
}
