// SEMENTARA, pindahkan ke packages/contracts setelah JK-04.
//
// Kontrak provider-service BE lewat gateway (/api/v1/provider). Decimal Prisma
// (latitude, longitude, ratingAvg) dikirim sebagai string.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { ApiError, apiRequest } from "./client";
import { providerCategorySchema, type ProviderCategory } from "./provider-directory";
import { queryKeys } from "./query-keys";

const decimal = z.union([z.string(), z.number()]).transform(Number).pipe(z.number().finite());

export const verificationStatusSchema = z.enum(["PENDING", "VERIFIED", "REJECTED"]);
export type VerificationStatus = z.infer<typeof verificationStatusSchema>;

export const availabilitySlotSchema = z.object({
  id: z.string(),
  providerId: z.string(),
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z.string(),
  endTime: z.string(),
});
export type AvailabilitySlot = z.infer<typeof availabilitySlotSchema>;

export const providerProfileSchema = z.object({
  id: z.string(),
  userId: z.string(),
  displayName: z.string(),
  bio: z.string().nullable(),
  city: z.string(),
  latitude: decimal.nullable(),
  longitude: decimal.nullable(),
  verificationStatus: verificationStatusSchema,
  ratingAvg: decimal,
  ratingCount: z.number().int().nonnegative(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ProviderProfile = z.infer<typeof providerProfileSchema>;

const myProviderSchema = providerProfileSchema.extend({
  availability: z.array(availabilitySlotSchema),
  categories: z.array(providerCategorySchema).default([]),
});
export type MyProvider = z.infer<typeof myProviderSchema>;

const envelope = <T extends z.ZodType>(data: T) => z.object({ data, error: z.null(), meta: z.object({}) });

/** Profil provider milik user yang login, atau `null` bila belum mendaftar jadi provider. */
export async function fetchMyProvider({ signal }: { signal?: AbortSignal } = {}): Promise<MyProvider | null> {
  try {
    const response = await apiRequest("/api/v1/provider/me", envelope(myProviderSchema), { signal });
    return response.data;
  } catch (error) {
    if (error instanceof ApiError && error.code === "PROVIDER_NOT_FOUND") return null;
    throw error;
  }
}

export function useMyProvider() {
  return useQuery({
    queryKey: queryKeys.provider.me,
    queryFn: ({ signal }) => fetchMyProvider({ signal }),
    retry: false,
  });
}

export type ProviderProfileInput = { displayName: string; bio?: string; city: string };
export type AvailabilityInput = { dayOfWeek: number; startTime: string; endTime: string };

export async function applyProvider(input: ProviderProfileInput): Promise<ProviderProfile> {
  const response = await apiRequest("/api/v1/provider/apply", envelope(providerProfileSchema), {
    method: "POST",
    body: input,
  });
  return response.data;
}

export async function updateMyProvider(input: ProviderProfileInput): Promise<ProviderProfile> {
  const response = await apiRequest("/api/v1/provider/me", envelope(providerProfileSchema), {
    method: "PATCH",
    body: input,
  });
  return response.data;
}

/** Mengganti seluruh jadwal (BE menghapus jadwal lama lalu menyimpan daftar baru). */
export async function replaceAvailability(slots: AvailabilityInput[]): Promise<AvailabilitySlot[]> {
  const response = await apiRequest("/api/v1/provider/me/availability", envelope(z.array(availabilitySlotSchema)), {
    method: "PUT",
    body: slots,
  });
  return response.data;
}

/** Batas BE. */
export const MAX_PROVIDER_CATEGORIES = 10;

export const providerCategoriesInputSchema = z.object({
  categoryIds: z
    .array(z.guid("Kategori tidak valid."))
    .max(MAX_PROVIDER_CATEGORIES, `Maksimal ${MAX_PROVIDER_CATEGORIES} kategori.`)
    // BE membandingkan id tanpa membedakan huruf besar-kecil.
    .refine((ids) => new Set(ids.map((id) => id.toLowerCase())).size === ids.length, "Kategori tidak boleh ganda."),
});
export type ProviderCategoriesInput = z.infer<typeof providerCategoriesInputSchema>;

/** Mengganti seluruh kategori provider. Input tidak valid ditolak tanpa memanggil BE. */
export async function replaceProviderCategories(input: ProviderCategoriesInput): Promise<ProviderCategory[]> {
  const parsed = providerCategoriesInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ApiError("VALIDATION_ERROR", parsed.error.issues[0]?.message ?? "Kategori tidak valid.", null);
  }
  const response = await apiRequest("/api/v1/provider/me/categories", envelope(z.array(providerCategorySchema)), {
    method: "PUT",
    body: parsed.data,
  });
  return response.data;
}

function useProviderMutation<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.provider.me }),
  });
}

export const useApplyProvider = () => useProviderMutation(applyProvider);
export const useUpdateMyProvider = () => useProviderMutation(updateMyProvider);
export const useReplaceAvailability = () => useProviderMutation(replaceAvailability);

export function useReplaceProviderCategories() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: replaceProviderCategories,
    onSuccess: (categories) => {
      // Dipasang dulu agar pilihan tetap benar walau muat ulang profil gagal.
      queryClient.setQueryData<MyProvider | null>(queryKeys.provider.me, (current) => current && { ...current, categories });
      // Kategori juga tampil di direktori: daftar, detail, dan jumlah per kategori.
      return queryClient.invalidateQueries({ queryKey: queryKeys.provider.all });
    },
  });
}
