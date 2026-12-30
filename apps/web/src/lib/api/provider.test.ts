import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";

import { server } from "@/mocks/server";

import { fetchMyProvider, replaceProviderCategories } from "./provider";

const URL_ME = "http://api.test/api/v1/provider/me";
const id = (n: number) => `40934aeb-47fa-4ca9-a36c-${String(n).padStart(12, "0")}`;
const category = { id: id(1), name: "Servis AC", slug: "servis-ac" };
const envelope = (data: unknown) => HttpResponse.json({ data, error: null, meta: { requestId: "r-1" } } as object);

/** PUT tiruan yang mencatat request. */
function mockPut(respond: () => Response) {
  const requests: { method: string; body: unknown }[] = [];
  server.use(
    http.all(`${URL_ME}/categories`, async ({ request }) => {
      requests.push({ method: request.method, body: await request.json() });
      return respond();
    }),
  );
  return requests;
}

describe("replaceProviderCategories", () => {
  it("mengirim PUT dengan categoryIds, termasuk daftar kosong", async () => {
    const requests = mockPut(() => envelope([category]));
    await expect(replaceProviderCategories({ categoryIds: [id(1)] })).resolves.toEqual([category]);
    await replaceProviderCategories({ categoryIds: [] });
    expect(requests).toEqual([
      { method: "PUT", body: { categoryIds: [id(1)] } },
      { method: "PUT", body: { categoryIds: [] } },
    ]);
  });

  it.each([
    ["lebih dari 10", Array.from({ length: 11 }, (_, n) => id(n)), "Maksimal 10 kategori."],
    ["ganda", [id(1), id(1).toUpperCase()], "Kategori tidak boleh ganda."],
    ["bukan GUID", ["servis-ac"], "Kategori tidak valid."],
  ])("menolak %s tanpa request", async (_, categoryIds, message) => {
    const requests = mockPut(() => envelope([]));
    await expect(replaceProviderCategories({ categoryIds })).rejects.toMatchObject({ code: "VALIDATION_ERROR", message });
    expect(requests).toEqual([]);
  });

  it("menolak respons yang salah bentuk", async () => {
    mockPut(() => envelope([{ categoryId: id(1) }]));
    await expect(replaceProviderCategories({ categoryIds: [id(1)] })).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  });
});

describe("fetchMyProvider", () => {
  const profile = {
    id: "p-1",
    userId: "u-1",
    displayName: "Budi Teknik",
    bio: null,
    city: "Bandung",
    latitude: null,
    longitude: null,
    verificationStatus: "VERIFIED",
    ratingAvg: "0",
    ratingCount: 0,
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    availability: [],
  };

  it("membaca categories, dan [] bila BE tidak mengirimnya", async () => {
    server.use(http.get(URL_ME, () => envelope({ ...profile, categories: [category] })));
    await expect(fetchMyProvider()).resolves.toMatchObject({ categories: [category] });
    server.use(http.get(URL_ME, () => envelope(profile)));
    await expect(fetchMyProvider()).resolves.toMatchObject({ categories: [] });
  });
});
