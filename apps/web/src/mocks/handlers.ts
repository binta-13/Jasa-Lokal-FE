// Handler MSW meniru catalog-service BE lewat gateway. Origin memakai wildcard agar tidak
// bergantung pada NEXT_PUBLIC_API_URL. Seperti BE: filter hanya `q` (title/description,
// case-insensitive), `categoryId`, dan `providerId`; urut createdAt terbaru.
import { http, HttpResponse } from "msw";

import { mockCategories, mockServices } from "./fixtures/services";

/** Untuk uji manual kondisi error: cari dengan kata kunci ini. */
export const MOCK_ERROR_QUERY = "error";

export const handlers = [
  http.get("*/api/v1/catalog/categories", () => HttpResponse.json({ data: mockCategories, error: null, meta: {} })),

  http.get("*/api/v1/catalog/services", ({ request }) => {
    const params = new URL(request.url).searchParams;
    const q = params.get("q")?.toLowerCase();
    const categoryId = params.get("categoryId");
    const providerId = params.get("providerId");

    if (q === MOCK_ERROR_QUERY) {
      return HttpResponse.json(
        { data: null, error: { code: "INTERNAL_ERROR", message: "Simulasi error dari mock." }, meta: {} },
        { status: 500 },
      );
    }

    const data = mockServices
      .filter((item) => item.isActive)
      .filter((item) => !categoryId || item.categoryId === categoryId)
      .filter((item) => !providerId || item.providerId === providerId)
      .filter((item) => !q || `${item.title} ${item.description}`.toLowerCase().includes(q))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return HttpResponse.json({ data, error: null, meta: { count: data.length } });
  }),
];
