// SEMENTARA, pindahkan ke packages/contracts setelah JK-04.
//
// Kontrak auth BE (auth-service lewat gateway, JK-15e): login, register, dan refresh memasang
// cookie httpOnly; body hanya berisi `user` dan `expiresIn`. FE tidak pernah memegang token.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { apiRequest, withAuthLock } from "./client";
import { queryKeys } from "./query-keys";

// BE saat ini hanya mengirim USER | ADMIN. PROVIDER belum diputuskan (lihat JK-15d); mode
// provider di FE ditentukan dari GET /provider/me, bukan dari peran ini.
export const userRoleSchema = z.enum(["USER", "PROVIDER", "ADMIN"]);

export const authUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: userRoleSchema,
  avatarUrl: z.string().nullable(),
});
export type AuthUser = z.infer<typeof authUserSchema>;

const authResponseSchema = z.object({
  data: z.object({ user: authUserSchema, expiresIn: z.number().int().positive() }),
  error: z.null(),
  meta: z.object({}),
});

export type LoginInput = { email: string; password: string };
export type RegisterInput = { name: string; email: string; phone: string; password: string };

/** Cookie sesi dipasang BE; yang dikembalikan hanya `user`. */
async function startSession(path: string, input: LoginInput | RegisterInput): Promise<AuthUser> {
  const { data } = await withAuthLock((signal) =>
    apiRequest(path, authResponseSchema, { method: "POST", body: input, signal }),
  );
  return data.user;
}

export function login(input: LoginInput): Promise<AuthUser> {
  return startSession("/api/v1/auth/login", input);
}

export function registerAccount(input: RegisterInput): Promise<AuthUser> {
  return startSession("/api/v1/auth/register", input);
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

/**
 * Cabut sesi perangkat ini. Menunggu refresh yang sedang berjalan agar BE mencabut token hasil
 * rotasi terakhir. Bila gagal, cookie httpOnly tetap ada dan JS tidak bisa menghapusnya, jadi
 * error harus ditampilkan ke pengguna.
 */
export function logout(): Promise<void> {
  return withAuthLock((signal) => apiRequest("/api/v1/auth/logout", z.undefined(), { method: "POST", signal }));
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    // Hanya bila berhasil: saat gagal, cookie masih ada dan pengguna masih login.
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
