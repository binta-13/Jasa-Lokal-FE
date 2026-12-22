// Data fiktif untuk mock /search/services. `categorySlug` hanya dipakai handler untuk
// filter kategori dan tidak dikirim di respons (bukan field kontrak).
import type { SearchServiceItem } from "@/lib/api/search-types";

export type MockService = SearchServiceItem & { categorySlug: string };

const provider = (id: string, displayName: string, city: string, ratingAvg: number | null, ratingCount: number) => ({
  id,
  displayName,
  city,
  ratingAvg,
  ratingCount,
});

export const mockServices: MockService[] = [
  {
    id: "svc-01",
    title: "Cuci AC Split 1/2-1 PK",
    priceType: "FIXED",
    price: 75000,
    categorySlug: "servis-ac",
    provider: provider("prv-01", "Sejuk Teknik", "Jakarta", 4.8, 126),
  },
  {
    id: "svc-02",
    title: "Isi Freon AC R32",
    priceType: "FIXED",
    price: 180000,
    categorySlug: "servis-ac",
    provider: provider("prv-02", "Dingin Jaya AC", "Bandung", 4.5, 58),
  },
  {
    id: "svc-03",
    title: "Bongkar Pasang AC",
    priceType: "FIXED",
    price: 350000,
    categorySlug: "servis-ac",
    provider: provider("prv-01", "Sejuk Teknik", "Jakarta", 4.8, 126),
  },
  {
    id: "svc-04",
    title: "Bersih Rumah Harian",
    priceType: "HOURLY",
    price: 45000,
    categorySlug: "kebersihan-rumah",
    provider: provider("prv-03", "Rapi Bersih", "Surabaya", 4.9, 210),
  },
  {
    id: "svc-05",
    title: "Deep Cleaning Kamar Mandi",
    priceType: "FIXED",
    price: 250000,
    categorySlug: "kebersihan-rumah",
    provider: provider("prv-04", "Kilau Rumah", "Jakarta", null, 0),
  },
  {
    id: "svc-06",
    title: "Perbaikan Pipa Bocor",
    priceType: "HOURLY",
    price: 60000,
    categorySlug: "perbaikan-rumah",
    provider: provider("prv-05", "Tukang Andal Pak Budi", "Bandung", 4.2, 37),
  },
  {
    id: "svc-07",
    title: "Instalasi Listrik Rumah",
    priceType: "FIXED",
    price: 400000,
    categorySlug: "perbaikan-rumah",
    provider: provider("prv-06", "Watt Elektrik", "Yogyakarta", 4.6, 44),
  },
  {
    id: "svc-08",
    title: "Servis Kulkas dan Mesin Cuci",
    priceType: "FIXED",
    price: 150000,
    categorySlug: "elektronik",
    provider: provider("prv-07", "Elektro Prima", "Surabaya", 4.4, 73),
  },
  {
    id: "svc-09",
    title: "Angkut Barang Pindahan (Pikap)",
    priceType: "FIXED",
    price: 500000,
    categorySlug: "pindahan",
    provider: provider("prv-08", "Angkut Kilat", "Jakarta", 4.7, 91),
  },
  {
    id: "svc-10",
    title: "Potong Rumput dan Rapikan Taman",
    priceType: "HOURLY",
    price: 50000,
    categorySlug: "taman",
    provider: provider("prv-09", "Hijau Asri", "Yogyakarta", 3.9, 12),
  },
];
