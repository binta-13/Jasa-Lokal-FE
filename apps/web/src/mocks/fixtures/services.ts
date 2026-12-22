// Data fiktif dengan bentuk respons catalog-service BE (baris Service dan Category apa
// adanya). `price` berupa string seperti hasil serialisasi Prisma Decimal.
import type { Category } from "@/lib/api/search-types";

type MockServiceRow = {
  id: string;
  providerId: string;
  categoryId: string;
  title: string;
  description: string;
  priceType: "FIXED" | "HOURLY";
  price: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

const uuid = (prefix: string, n: number) => `${prefix}-0000-4000-8000-${String(n).padStart(12, "0")}`;
const categoryId = (n: number) => uuid("c0000000", n);
const providerId = (n: number) => uuid("b0000000", n);

export const mockCategories: Category[] = [
  { id: categoryId(1), name: "Kebersihan Rumah", slug: "kebersihan-rumah", parentId: null },
  { id: categoryId(2), name: "Servis AC", slug: "servis-ac", parentId: null },
  { id: categoryId(3), name: "Perbaikan Rumah", slug: "perbaikan-rumah", parentId: null },
  { id: categoryId(4), name: "Elektronik", slug: "elektronik", parentId: null },
  { id: categoryId(5), name: "Pindahan", slug: "pindahan", parentId: null },
  { id: categoryId(6), name: "Taman", slug: "taman", parentId: null },
];

const service = (
  n: number,
  category: number,
  provider: number,
  title: string,
  description: string,
  priceType: MockServiceRow["priceType"],
  price: string,
): MockServiceRow => {
  // Urutan createdAt menurun mengikuti n agar mock meniru `orderBy createdAt desc`.
  const createdAt = new Date(Date.UTC(2026, 10, 30 - n)).toISOString();
  return {
    id: uuid("a0000000", n),
    providerId: providerId(provider),
    categoryId: categoryId(category),
    title,
    description,
    priceType,
    price,
    isActive: true,
    createdAt,
    updatedAt: createdAt,
  };
};

export const mockServices: MockServiceRow[] = [
  service(1, 2, 1, "Cuci AC Split 1/2-1 PK", "Cuci unit indoor dan outdoor.", "FIXED", "75000"),
  service(2, 2, 2, "Isi Freon AC R32", "Isi ulang freon dan cek tekanan.", "FIXED", "180000"),
  service(3, 2, 1, "Bongkar Pasang AC", "Pindah unit AC termasuk vakum.", "FIXED", "350000"),
  service(4, 1, 3, "Bersih Rumah Harian", "Sapu, pel, dan rapikan ruangan.", "HOURLY", "45000"),
  service(5, 1, 4, "Deep Cleaning Kamar Mandi", "Bersihkan kerak dan jamur.", "FIXED", "250000"),
  service(6, 3, 5, "Perbaikan Pipa Bocor", "Cek dan tambal pipa bocor.", "HOURLY", "60000"),
  service(7, 3, 6, "Instalasi Listrik Rumah", "Pasang titik lampu dan stopkontak.", "FIXED", "400000"),
  service(8, 4, 7, "Servis Kulkas dan Mesin Cuci", "Diagnosa dan perbaikan ringan.", "FIXED", "150000"),
  service(9, 5, 8, "Angkut Barang Pindahan (Pikap)", "Angkut barang dalam kota.", "FIXED", "500000"),
  service(10, 6, 9, "Potong Rumput dan Rapikan Taman", "Potong rumput dan pangkas tanaman.", "HOURLY", "50000"),
];
