// SEMENTARA, pindahkan ke packages/contracts setelah JK-04.
//
// Kelola layanan milik provider lewat catalog-service BE (/api/v1/catalog/services).
// Catatan BE saat ini: GET hanya mengembalikan layanan aktif, DELETE menonaktifkan
// (soft delete), dan PATCH hanya menerima title, description, price, isActive.
import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { apiGet, apiRequest } from "./client";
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

export type CreateServiceInput = {
  providerId: string;
  categoryId: string;
  title: string;
  description: string;
  priceType: PriceType;
  price: number;
};
export type UpdateServiceInput = { id: string; title: string; description: string; price: number };

export async function createService(input: CreateServiceInput): Promise<CatalogService> {
  const response = await apiRequest("/api/v1/catalog/services", serviceResponseSchema, { method: "POST", body: input });
  return response.data;
}

export async function updateService({ id, ...input }: UpdateServiceInput): Promise<CatalogService> {
  const response = await apiRequest(`/api/v1/catalog/services/${encodeURIComponent(id)}`, serviceResponseSchema, {
    method: "PATCH",
    body: input,
  });
  return response.data;
}

export async function deleteService(id: string): Promise<void> {
  await apiRequest(`/api/v1/catalog/services/${encodeURIComponent(id)}`, z.undefined(), { method: "DELETE" });
}

function useServiceMutation<TInput, TResult>(mutationFn: (input: TInput) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    // Daftar milik provider dan hasil pencarian sama-sama berubah.
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["catalog", "services"] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.search.all }),
      ]),
  });
}

export const useCreateService = () => useServiceMutation(createService);
export const useUpdateService = () => useServiceMutation(updateService);
export const useDeleteService = () => useServiceMutation(deleteService);
