// SEMENTARA, pindahkan ke packages/contracts setelah JK-04.
//
// Kelola layanan milik provider lewat catalog-service BE (/api/v1/catalog/services).
// Catatan BE saat ini: GET /services hanya mengembalikan layanan aktif, sedangkan /services/mine
// juga yang nonaktif. PATCH hanya menerima title, description, price, isActive. Layanan tidak bisa
// dihapus: DELETE sama dengan PATCH isActive false.
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { ApiError, apiGet, apiRequest } from "./client";
import { isNotFoundError } from "./provider-directory";
import { queryKeys } from "./query-keys";
import { categoriesQueryOptions } from "./search";
import { searchServiceItemSchema, searchServicesResponseSchema, type PriceType } from "./search-types";

export const catalogServiceSchema = searchServiceItemSchema;
export type CatalogService = z.infer<typeof catalogServiceSchema>;

const serviceResponseSchema = z.object({ data: catalogServiceSchema, error: z.null(), meta: z.object({}) });

export function useCategories() {
  return useQuery(categoriesQueryOptions());
}

export async function fetchProviderServices(
  providerId: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<CatalogService[]> {
  const response = await apiGet("/api/v1/catalog/services", searchServicesResponseSchema, {
    query: new URLSearchParams({ providerId }),
    signal,
  });
  return response.data;
}

/** Layanan aktif milik satu provider. Dipakai `prefetchQuery` di server dan `useQuery` di client. */
export function providerServicesQueryOptions(providerId: string) {
  return queryOptions({
    queryKey: queryKeys.catalog.providerServices(providerId),
    queryFn: ({ signal }) => fetchProviderServices(providerId, { signal }),
  });
}

export function useProviderServices(providerId: string | undefined) {
  return useQuery({ ...providerServicesQueryOptions(providerId ?? ""), enabled: Boolean(providerId) });
}

/** Semua layanan milik provider yang login, termasuk yang nonaktif. BE menjawab 403 bila belum punya profil provider. */
export async function fetchMyServices({ signal }: { signal?: AbortSignal } = {}): Promise<CatalogService[]> {
  const response = await apiRequest("/api/v1/catalog/services/mine?includeInactive=true", searchServicesResponseSchema, {
    signal,
  });
  return response.data;
}

export function useMyServices({ enabled }: { enabled: boolean }) {
  return useQuery({
    queryKey: queryKeys.catalog.myServices,
    queryFn: ({ signal }) => fetchMyServices({ signal }),
    enabled,
  });
}

// Detail layanan publik: GET /api/v1/catalog/services/:id. BE menjawab 400 untuk id yang bukan
// UUID, jadi id divalidasi dulu tanpa memanggil BE. z.guid() sengaja longgar
// (8-4-4-4-12 hex apa pun), sama dengan tipe uuid Postgres; z.uuid() menolak versi/varian lain.
const serviceIdSchema = z.guid();
export const isServiceId = (id: string): boolean => serviceIdSchema.safeParse(id).success;

const serviceNotFound = () => new ApiError("SERVICE_NOT_FOUND", "Layanan tidak ditemukan.", 404);

/** Id tidak valid dan layanan nonaktif diperlakukan sama dengan 404 dari BE. */
export async function fetchService(id: string, { signal }: { signal?: AbortSignal } = {}): Promise<CatalogService> {
  if (!isServiceId(id)) throw serviceNotFound();
  const response = await apiGet(`/api/v1/catalog/services/${encodeURIComponent(id)}`, serviceResponseSchema, {
    signal,
  });
  if (!response.data.isActive) throw serviceNotFound();
  return response.data;
}

export function serviceQueryOptions(id: string) {
  return queryOptions({
    queryKey: queryKeys.catalog.service(id),
    queryFn: ({ signal }) => fetchService(id, { signal }),
    // 404 sudah final; error lain dicoba ulang sekali.
    retry: (failureCount, error) => !isNotFoundError(error) && failureCount < 1,
  });
}

export function useService(id: string) {
  return useQuery(serviceQueryOptions(id));
}

export type CreateServiceInput = {
  providerId: string;
  categoryId: string;
  title: string;
  description: string;
  priceType: PriceType;
  price: number;
};
export type UpdateServiceInput = { id: string; title: string; description: string; price: number };
export type SetServiceActiveInput = { id: string; isActive: boolean };

export async function createService(input: CreateServiceInput): Promise<CatalogService> {
  const response = await apiRequest("/api/v1/catalog/services", serviceResponseSchema, { method: "POST", body: input });
  return response.data;
}

export async function updateService({
  id,
  ...input
}: UpdateServiceInput | SetServiceActiveInput): Promise<CatalogService> {
  const response = await apiRequest(`/api/v1/catalog/services/${encodeURIComponent(id)}`, serviceResponseSchema, {
    method: "PATCH",
    body: input,
  });
  return response.data;
}

function useServiceMutation<TInput>(mutationFn: (input: TInput) => Promise<CatalogService>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (saved) => {
      // Langsung dari jawaban BE, agar tetap benar walau pemuatan ulang di bawah gagal.
      queryClient.setQueryData<CatalogService[]>(queryKeys.catalog.myServices, (services) =>
        services?.map((service) => (service.id === saved.id ? saved : service)),
      );
      // Daftar sendiri, profil publik, detail layanan, dan hasil pencarian sama-sama berubah.
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ["catalog", "services"] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.search.all }),
      ]);
    },
    // Ditolak: status verifikasi mungkin baru berubah.
    onError: (error) => {
      if (error instanceof ApiError && error.status === 403) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.provider.me });
      }
    },
  });
}

export const useCreateService = () => useServiceMutation(createService);
export const useUpdateService = () => useServiceMutation<UpdateServiceInput>(updateService);
export const useSetServiceActive = () => useServiceMutation<SetServiceActiveInput>(updateService);
