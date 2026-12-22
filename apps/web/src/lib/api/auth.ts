// SEMENTARA, pindahkan ke packages/contracts setelah JK-04.
//
// Kontrak auth BE (Jasa-Lokal-BE, auth-service lewat gateway): tanpa cookie. Login, register,
// dan refresh mengembalikan `user` beserta `accessToken` (berlaku `expiresIn` detik) dan
// `refreshToken` (dirotasi, sekali pakai) di body. Endpoint terproteksi memakai header
// `Authorization: Bearer`. Token disimpan lewat token-store.ts dan tidak pernah dikembalikan
// ke komponen atau query cache.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { ApiError, apiRequest, refreshSession, sessionTokensSchema } from "./client";
import { queryKeys } from "./query-keys";
import { clearSession, getRefreshToken, setSession } from "./token-store";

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
  data: sessionTokensSchema.extend({ user: authUserSchema, expiresIn: z.number().int().positive() }),
  error: z.null(),
  meta: z.object({}),
});

export type LoginInput = { email: string; password: string };
export type RegisterInput = { name: string; email: string; phone: string; password: string };

/** Simpan token dari respons login/register; yang dikembalikan hanya `user`. */
async function startSession(path: string, input: LoginInput | RegisterInput): Promise<AuthUser> {
  const { data } = await apiRequest(path, authResponseSchema, { method: "POST", body: input });
  setSession({ accessToken: data.accessToken, refreshToken: data.refreshToken });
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
 * Cabut refresh token perangkat ini saja (dengan body `{ refreshToken }`; tanpa body BE
 * mencabut semua sesi user). Dibaca saat dipanggil agar memakai token hasil rotasi terbaru.
 */
function postLogout(refreshToken: string): Promise<void> {
  return apiRequest("/api/v1/auth/logout", z.undefined(), { method: "POST", body: { refreshToken } });
}

/** Token lokal selalu dibersihkan, walau request ke BE gagal (401, 5xx, jaringan putus). */
export async function logout(): Promise<void> {
  try {
    const refreshToken = getRefreshToken();
    // Tidak ada sesi lokal yang bisa dicabut.
    if (!refreshToken) return;
    try {
      await postLogout(refreshToken);
    } catch (error) {
      // Access token kedaluwarsa atau belum ada (setelah reload): refresh sekali lalu ulangi.
      if (!(error instanceof ApiError && error.status === 401)) throw error;
      await refreshSession();
      const rotated = getRefreshToken();
      if (rotated) await postLogout(rotated);
    }
  } finally {
    clearSession();
  }
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    // Sesi lokal sudah dibersihkan (berhasil maupun gagal); cache sesi lama ikut dibuang.
    onSettled: () => queryClient.clear(),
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
