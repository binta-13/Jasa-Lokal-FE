import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { http, HttpResponse, type JsonBodyType } from "msw";
import type { ReactElement } from "react";

import { ToastProvider } from "@/components/ui/toast";
import { server } from "@/mocks/server";

export const API = "http://api.test/api/v1";

export const me = {
  id: "u-1",
  name: "Budi Santoso",
  email: "budi@contoh.id",
  role: "USER",
  phone: "081234567890",
  avatarUrl: null,
};

export const providerProfile = {
  id: "p-1",
  userId: "u-1",
  displayName: "Budi Teknik",
  bio: null,
  city: "Bandung",
  latitude: null,
  longitude: null,
  verificationStatus: "PENDING",
  ratingAvg: "0",
  ratingCount: 0,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
  availability: [{ id: "a-1", providerId: "p-1", dayOfWeek: 1, startTime: "08:00", endTime: "17:00" }],
};

export const ok = (data: JsonBodyType, status = 200) => HttpResponse.json({ data, error: null, meta: {} }, { status });
export const fail = (status: number, code: string, message: string) =>
  HttpResponse.json({ data: null, error: { code, message }, meta: {} }, { status });

/** Sesi login dengan atau tanpa profil provider. */
export function mockSession({ provider }: { provider: boolean }) {
  server.use(
    http.get(`${API}/auth/me`, () => ok(me)),
    http.get(`${API}/provider/me`, () =>
      provider ? ok(providerProfile) : fail(404, "PROVIDER_NOT_FOUND", "Profil provider belum tersedia"),
    ),
  );
}

export function renderWithClient(ui: ReactElement) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <ToastProvider>{ui}</ToastProvider>
      </QueryClientProvider>,
    ),
  };
}
