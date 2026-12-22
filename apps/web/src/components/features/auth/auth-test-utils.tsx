import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactElement } from "react";

import { ToastProvider } from "@/components/ui/toast";
import { server } from "@/mocks/server";

export const API = "http://api.test";
export const testUser = { id: "u-1", name: "Budi Santoso", email: "budi@contoh.id", role: "USER", avatarUrl: null };
export const testTokens = { accessToken: "access-1", refreshToken: "refresh-1-aaaaaaaaaaaaaaaaaaaa" };

export function renderWithProviders(ui: ReactElement) {
  const queryClient = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>{ui}</ToastProvider>
    </QueryClientProvider>,
  );
}

/** Pasang handler endpoint auth dan kembalikan body request yang diterima. */
export function mockAuthEndpoint(path: "login" | "register", respond: () => Response) {
  const bodies: unknown[] = [];
  server.use(
    http.post(`${API}/api/v1/auth/${path}`, async ({ request }) => {
      bodies.push(await request.json());
      return respond();
    }),
  );
  return bodies;
}

export const authOk = (status = 200) =>
  HttpResponse.json({ data: { user: testUser, ...testTokens, expiresIn: 900 }, error: null, meta: {} }, { status });

export const authError = (status: number, code: string, message: string) =>
  HttpResponse.json({ data: null, error: { code, message }, meta: {} }, { status });
