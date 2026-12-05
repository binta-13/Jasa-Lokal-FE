// SEMENTARA, pindahkan ke packages/contracts setelah JK-04.
//
// Kontrak auth BE (Jasa-Lokal-BE, auth-service lewat gateway): sesi disimpan BE sebagai
// httpOnly cookie. Respons login/register hanya berisi `user`; tidak ada token di body.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { apiRequest } from "./client";
import { queryKeys } from "./query-keys";

export const userRoleSchema = z.enum(["USER", "PROVIDER", "ADMIN"]);

export const authUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: userRoleSchema,
});
export type AuthUser = z.infer<typeof authUserSchema>;

const authResponseSchema = z.object({
  data: z.object({ user: authUserSchema }),
  error: z.null(),
  meta: z.object({}),
});

export type LoginInput = { email: string; password: string };
export type RegisterInput = { name: string; email: string; phone: string; password: string };

export async function login(input: LoginInput): Promise<AuthUser> {
  const response = await apiRequest("/api/v1/auth/login", authResponseSchema, { method: "POST", body: input });
  return response.data.user;
}

export async function registerAccount(input: RegisterInput): Promise<AuthUser> {
  const response = await apiRequest("/api/v1/auth/register", authResponseSchema, { method: "POST", body: input });
  return response.data.user;
}

function useAuthMutation<TInput>(mutationFn: (input: TInput) => Promise<AuthUser>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    // Data milik sesi sebelumnya (bila ada) tidak boleh terbawa ke user baru. Profil
    // lengkap diambil ulang lewat GET /auth/me di dasbor.
    onSuccess: () => queryClient.clear(),
  });
}

export function useLogin() {
  return useAuthMutation(login);
}

export function useRegister() {
  return useAuthMutation(registerAccount);
}

/** GET /auth/me: field lebih lengkap daripada `user` di respons login. */
export const meSchema = authUserSchema.extend({
  phone: z.string().nullable(),
  avatarUrl: z.string().nullable(),
});
export type Me = z.infer<typeof meSchema>;

const meResponseSchema = z.object({ data: meSchema, error: z.null(), meta: z.object({}) });

export async function fetchMe({ signal }: { signal?: AbortSignal } = {}): Promise<Me> {
  const response = await apiRequest("/api/v1/auth/me", meResponseSchema, { signal });
  return response.data;
}

/**
 * Sesi aktif. 401 ditangani client API (refresh sekali, lalu redirect ke /login), jadi
 * hanya dipakai di halaman yang wajib login.
 */
export function useMe() {
  return useQuery({ queryKey: queryKeys.auth.me, queryFn: ({ signal }) => fetchMe({ signal }), retry: false });
}

export async function logout(): Promise<void> {
  await apiRequest("/api/v1/auth/logout", z.undefined(), { method: "POST" });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    // Cookie sudah dihapus BE; cache sesi lama ikut dibuang.
    onSuccess: () => queryClient.clear(),
  });
}

const DEFAULT_AFTER_LOGIN = "/dashboard";

/**
 * Tujuan setelah login: `?next=` dari redirect sesi habis (lihat auth-redirect.ts), hanya
 * bila path internal. `//evil.com` dan URL absolut ditolak agar tidak jadi open redirect.
 */
export function getPostLoginPath(search: string): string {
  const next = new URLSearchParams(search).get("next");
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return DEFAULT_AFTER_LOGIN;
  if (next === "/login" || next.startsWith("/login?") || next === "/register") return DEFAULT_AFTER_LOGIN;
  return next;
}
