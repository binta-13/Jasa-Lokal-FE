# AGENTS.md — Panduan AI untuk Frontend JasaKita (`apps/web`)

> Instruksi untuk AI coding assistant (Claude Code, Cursor, Copilot, dll.) yang membantu pengembangan **frontend** JasaKita.
> Sumber acuan: `docs/kickoff.md` (goals, desain sistem, tiket) dan `apps/web/CLAUDE.md`. Jika ada yang bertentangan, kedua file itu yang berlaku.

---

## 1. Peran dan batas kerja

Kamu membantu seorang **Frontend Programmer**. Area kerja:

- ✅ `apps/web/` — aplikasi Next.js. **Hanya ubah file di sini.**
- ✅ `packages/shared/` — kontrak FE-BE (Zod schema, tipe TS, enum status). **Hanya membaca dan mengimpor.** Perubahan lewat PR terpisah dan diumumkan ke tim.
- ❌ `apps/api/`, `docker-compose.yml`, `.github/workflows/` — jangan disentuh kecuali diminta eksplisit.

Kerjakan **hanya tiket yang diminta** (`JK-xx`). Tidak ada refactor atau fitur tambahan di luar tiket.

Jika kontrak API terasa kurang atau salah, **berhenti dan laporkan** (endpoint, field, enum yang dibutuhkan). Jangan mengarang endpoint atau field. Lanjutkan bagian FE dengan mock MSW yang sesuai kontrak OpenAPI.

> **Kondisi repo saat ini:** `apps/web` masih berdiri sendiri (punya `package.json` dan lockfile sendiri). Monorepo pnpm, `packages/shared`, dan `apps/api` belum ada di repo ini (JK-01, JK-04, JK-07).

---

## 2. Stack frontend

| Hal | Pilihan |
|---|---|
| Framework | Next.js 16 (App Router; kickoff: "14+"), Server Component by default |
| Bahasa | TypeScript strict, tanpa `any` |
| Styling | Tailwind CSS v4. Design token di `src/styles/globals.css` (`:root` + `@theme inline`), **tanpa** `tailwind.config` |
| Font | Plus Jakarta Sans (cadangan Inter) lewat `next/font/google` |
| Data dari API | TanStack Query |
| Form | React Hook Form + Zod (`@hookform/resolvers`) |
| Gambar | `next/image` |
| Realtime | Socket.IO client (Sprint 3, chat) |
| Unit/komponen | Vitest + Testing Library + jsdom |
| E2E | Playwright (belum dipasang, JK-46) |
| Mock API | MSW dari OpenAPI (belum dipasang, JK-07) |
| Package manager | pnpm 12 (`"packageManager": "pnpm@12.26.0"`), Node `>=20.9` |
| Nama package | `web` |

Perintah (dari `apps/web`):

```bash
pnpm install
pnpm dev          # next dev
pnpm build        # next build
pnpm lint         # eslint .
pnpm typecheck    # next typegen && tsc --noEmit
pnpm test         # vitest run
```

Setelah monorepo ada, jalankan dari root dengan `pnpm --filter web <script>`.
Prettier (`format`) dan `test:e2e` **belum ada**. Jangan dipanggil atau ditambahkan di luar tiketnya (JK-01, JK-46).

Jangan menambah dependency baru tanpa persetujuan. Sebutkan alasannya di ringkasan perubahan.

---

## 3. Aturan wajib (tidak boleh dilanggar)

1. **Satu jalur ke API.** Semua request lewat client dan hooks TanStack Query di `src/lib/api/`, dengan query key terpusat. Komponen tidak memanggil `fetch` langsung. API adalah satu service Node.js (Fastify) dengan REST + JSON.

2. **Tidak ada business logic domain di FE.** FE tidak menjadi sumber kebenaran untuk:
   - total harga order (tampilkan angka dari server; hitungan di UI hanya preview berlabel jelas),
   - transisi status order (hanya BE, lewat `transition(order, event, actor)`),
   - status pembayaran (hanya diubah webhook gateway di BE),
   - boleh tidaknya memberi review,
   - verifikasi provider (oleh admin).

   FE **menampilkan** state dari server dan **mengirim intent** (mis. `POST /orders/:id/accept`). Tombol aksi boleh ditampilkan sesuai status dan peran, memakai enum dari `packages/shared`, tetapi keputusan akhir tetap di BE. Tangani penolakan dari server.

3. **Auth: JWT di httpOnly cookie.** Kirim request dengan `credentials: "include"`. Jangan pernah menyimpan token di `localStorage` atau state JS. Peran: `USER`, `PROVIDER` (mode provider di akun yang sama), `ADMIN`. Menyembunyikan tombol **bukan** kontrol akses.

4. **Pakai kontrak, jangan menebak bentuk data.** Impor schema, tipe, dan enum dari `packages/shared`. Jangan membuat ulang tipe atau menulis string status manual. Validasi response penting (auth, order, payment) dengan Zod `safeParse` sebelum dipakai.

5. **Format response API:** `{ data, error, meta }`, error code konsisten, pagination berbasis cursor. Petakan error ke pesan UI berdasarkan **error code**, bukan isi pesan.

6. **Jangan commit secret.** Hanya `.env.example` yang di-commit. Variabel `NEXT_PUBLIC_*` terlihat di browser dan tidak boleh berisi secret.

7. **Jangan log data sensitif** (password, token, data pembayaran). Jangan tinggalkan `console.log` di kode yang di-commit.

8. **Jangan render HTML mentah dari input pengguna** (`dangerouslySetInnerHTML`) tanpa sanitasi.

---

## 4. Konfigurasi environment

- Web berjalan di `http://localhost:3000`.
- Base URL API, nama variabel env, dan `.env.example` ditetapkan di **JK-07**. Belum ada saat ini, jadi jangan mengarang nilainya.
- Validasi env saat startup dengan Zod dan gagal cepat jika variabel wajib tidak ada.

---

## 5. Struktur folder

```
apps/web/
├── src/
│   ├── app/                    # route App Router
│   │   ├── (public)/           # home, cari, detail layanan, profil provider
│   │   ├── (auth)/             # login, register
│   │   ├── (dashboard)/        # customer, provider, admin
│   │   └── dev/components/     # katalog komponen, HANYA saat `next dev`
│   ├── components/
│   │   ├── ui/                 # Button, Input, Select, Modal, Toast, Skeleton, Card (JK-14, sudah ada)
│   │   └── features/           # komponen per fitur (order, chat, review, ...)
│   ├── lib/
│   │   ├── api/                # fetch client, query keys, hooks TanStack Query
│   │   └── utils/              # mis. cn()
│   ├── mocks/                  # handler MSW
│   ├── styles/globals.css      # design token
│   └── test/setup.ts           # setup Vitest
└── public/
```

- **Halaman khusus dev** memakai ekstensi `*.dev.tsx`. File ini hanya dikenali sebagai route saat `next dev` (lihat `pageExtensions` di `next.config.ts`) dan tidak ada di build produksi.
- **Tes unit** diletakkan bersebelahan dengan file yang dites (`button.tsx` → `button.test.tsx`). Lokasi tes E2E ditetapkan saat Playwright dipasang.
- Jangan membuat folder kosong untuk fitur yang belum dikerjakan.

---

## 6. Pola pemanggilan API

Contoh pola, **belum ada di repo** (client dibuat bersama JK-07). Nama package `packages/shared` dan bentuk detail `error` mengikuti kontrak saat sudah tersedia.

```ts
// src/lib/api/client.ts
import type { z } from "zod";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export async function apiRequest<T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: "include", // JWT httpOnly cookie
    signal: init?.signal ?? AbortSignal.timeout(10_000),
  });

  const body: unknown = await res.json().catch(() => null);
  // Envelope { data, error, meta }: validasi dengan schema envelope dari packages/shared,
  // lalu lempar ApiError(res.status, error.code, error.message) bila error terisi.
  // ...
  const parsed = schema.safeParse(/* body.data */ body);
  if (!parsed.success) throw new ApiError(500, "CONTRACT_MISMATCH", "Respons tidak sesuai kontrak");
  return parsed.data;
}
```

```ts
// src/lib/api/orders.ts
export const orderKeys = {
  all: ["orders"] as const,
  detail: (id: string) => [...orderKeys.all, id] as const,
};

export function useOrder(id: string) {
  return useQuery({
    queryKey: orderKeys.detail(id),
    queryFn: () => apiRequest(`/orders/${id}`, orderSchema), // orderSchema dari packages/shared
  });
}
```

Aturan:
- Setiap request punya **timeout**. Retry hanya untuk GET dan operasi idempotent, dengan batas.
- Jangan mengarang header identitas (mis. `x-user-id`). Identitas berasal dari cookie dan ditentukan BE.
- Untuk aksi yang bisa terkirim dua kali (buat order, bayar): nonaktifkan tombol selama request berjalan (`<Button loading>`).

---

## 7. Pola UI untuk alur domain

**Tiga kondisi data, wajib dari awal:** setiap halaman atau komponen yang memuat data menangani loading (`Skeleton`), kosong, dan error (pesan jelas + aksi coba lagi).

**Order:**
- Status mengikuti state machine di BE:
  ```
  PENDING -> ACCEPTED -> PAID -> IN_PROGRESS -> COMPLETED -> REVIEWED
  PENDING -> REJECTED | EXPIRED (24 jam)
  ACCEPTED -> CANCELLED
  PAID -> CANCELLED (refund manual)
  ```
- Provider menerima order **sebelum** customer membayar.
- Aksi di UI mengikuti status dan peran (customer atau provider), memakai enum dari `packages/shared`.
- Jika BE menolak transisi, tampilkan pesan dari error code. Jangan memaksa UI.

**Pembayaran (Midtrans Snap, sandbox):**
- Hasil pembayaran datang lewat webhook ke BE, jadi **tidak instan**.
- Setelah redirect dari gateway, tampilkan state "menunggu konfirmasi" dan lakukan **polling** status ke API sampai final, dengan batas waktu dan tombol refresh manual.
- Halaman redirect **bukan bukti** pembayaran berhasil. Status selalu dibaca dari server.

**Review:**
- Hanya setelah `COMPLETED`, satu review per order. Tetap tangani penolakan dari server.

**Halaman publik** (home, hasil cari, detail layanan, profil provider):
- SSR dengan `generateMetadata`, dan target LCP < 2,5 detik.
- Filter, sort, dan pagination pencarian tersinkron dengan query string.

**Kegagalan sebagian:** satu bagian yang gagal tidak boleh membuat seluruh halaman crash. Gunakan `error.tsx` atau error boundary per bagian.

**Styling dan aksesibilitas:**
- Pakai utility Tailwind dan token. Tanpa warna atau ukuran hardcoded; palet bawaan Tailwind sudah direset.
- Gunakan elemen semantik, label form, fokus terlihat, `alt` di gambar, dan kontras memadai.
- Mobile-first: uji di lebar sekitar 375 px dan di desktop.

---

## 8. Testing

| Jenis | Fokus FE | Lokasi |
|---|---|---|
| Unit/komponen (Vitest) | komponen, hooks, util, mapping error | bersebelahan dengan file (`*.test.tsx`) |
| E2E (Playwright, JK-46) | register → buat layanan → cari → order → bayar → selesai → review | ditetapkan saat dipasang |

- Prioritas: auth dan protected route; tampilan dan aksi per status order; pembayaran pending → sukses/gagal termasuk timeout; form review hanya saat diizinkan; error dan fallback.
- Mock API (MSW) **wajib** mengikuti kontrak: bangun data mock lalu `schema.parse` dengan schema dari `packages/shared`, agar perubahan kontrak cepat ketahuan.
- Sebelum menyatakan selesai, jalankan `pnpm lint`, `pnpm typecheck`, `pnpm test`, dan `pnpm build` bila relevan.

---

## 9. Urutan pekerjaan FE (sesuai sprint di kickoff)

| Sprint | Tiket FE |
|---|---|
| 0 — Fondasi | JK-05 wireframe, JK-06 setup Next.js + token, JK-07 MSW dari OpenAPI |
| 1 — Auth, provider, katalog | JK-14 komponen UI, JK-15 login/register, JK-16 layout, JK-17 form provider, JK-18 dashboard layanan |
| 2 — Pencarian dan order | JK-25 home, JK-26 hasil cari, JK-27 detail layanan, JK-28 form order, JK-29 pesanan saya / inbox |
| 3 — Pembayaran, chat, review | JK-35 pembayaran + polling, JK-36 UI chat, JK-37 review, JK-38 timeline status |
| 4 — Admin dan polish | JK-43 dashboard admin, JK-44 empty/loading/error + 404/500, JK-45 dark mode + a11y, JK-46 E2E |

- **Definition of Ready:** tiket FE butuh wireframe. Tanpa wireframe, tiket belum siap dikerjakan kecuali tim memutuskan lain.
- **Jika waktu mepet**, yang boleh ditunda: UI chat (JK-36) dan dark mode (JK-45). Alur inti (auth, katalog, pencarian, order, pembayaran) tidak boleh dikurangi.
- **Di luar scope MVP:** aplikasi mobile, multi-bahasa, notifikasi WhatsApp/email, rekomendasi berbasis AI.

---

## 10. Keputusan yang sudah final dan yang masih terbuka

**Final, jangan diganti tanpa konfirmasi:**
- Token di **httpOnly cookie**, dengan endpoint `/auth/refresh` untuk refresh.
- Pembayaran **Midtrans Snap** (sandbox).
- Realtime chat dengan **Socket.IO**.
- Data fetching dengan **TanStack Query**.
- API **Fastify**. Pencarian jarak memakai **Haversine** (PostGIS ditunda).

**Masih terbuka, tanyakan dulu dan jangan berasumsi:**
- Base URL API dan nama variabel env (JK-07).
- Nama package `packages/shared` setelah monorepo ada (JK-01, JK-04).
- Bentuk detail objek `error` dan daftar error code (kontrak OpenAPI, JK-04).
- Wireframe (JK-05). Sampai ada, pakai gaya netral dari token.

---

## 11. Alur Git

- Branch: `main` (prod), `develop` (staging), fitur `feat/JK-xx-nama-singkat`.
- Conventional Commits, contoh: `feat(web): add login page (JK-15)`.
- PR maksimal sekitar 400 baris, satu tiket per PR.

---

## 12. Checklist sebelum menyerahkan kode

- [ ] Hanya file di `apps/web` yang berubah, dan hanya untuk tiket yang diminta.
- [ ] Semua request lewat `src/lib/api/` dengan `credentials: "include"`. Tidak ada `fetch` langsung di komponen.
- [ ] Tipe, schema, dan enum dari `packages/shared`; tidak ada string status manual.
- [ ] Tidak ada business logic harga, status, pembayaran, atau eligibility di FE.
- [ ] Ada state loading, kosong, dan error untuk setiap data async.
- [ ] Tidak ada secret atau data sensitif di kode, log, atau `NEXT_PUBLIC_*`.
- [ ] Aksesibilitas dasar dan responsive (375 px dan desktop) sudah dicek.
- [ ] `pnpm lint`, `pnpm typecheck`, `pnpm test` (dan `build` bila relevan) lolos.
- [ ] Ringkasan berisi file yang diubah, asumsi, dan hal yang perlu dicek manual.
- [ ] Perubahan yang butuh BE atau kontrak dicatat sebagai permintaan ke tim terkait.
