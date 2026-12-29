"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";

import { ToastProvider } from "@/components/ui/toast";
import { removeLegacyRefreshToken } from "@/lib/api/legacy-token-cleanup";

export function Providers({ children }: { children: ReactNode }) {
  // Dibuat di useState agar satu instance per sesi browser dan tidak
  // terbagi antar-request saat SSR.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  useEffect(() => removeLegacyRefreshToken(), []);

  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  );
}
