# JasaKita: Marketplace Jasa Lokal

Dokumen project kickoff: goals, desain sistem, tiket sprint, dan aturan tim.

- **Stack:** Node.js, Next.js (App Router), Tailwind CSS, PostgreSQL
- **Tim:** 1 Frontend (FE), 1 Backend (BE), 1 Team Lead (TL)
- **Timeline:** 8 minggu (4 sprint x 2 minggu) + Sprint 0 (3 hari)
- **Estimasi total:** ± 220 story point

---

## 1. Goals

### Tujuan produk
- Mempertemukan **customer** dengan **provider** jasa lokal (tukang, les privat, fotografer, service AC, dll.) dalam satu alur: cari, pesan, bayar, selesai, review.
- Provider punya profil dan katalog layanan sendiri, customer menemukan lewat pencarian, filter kategori, dan lokasi.
- Admin dapat memverifikasi provider dan memoderasi konten.

### Tujuan teknis
- Kontrak API ditetapkan di awal supaya FE dan BE bisa berjalan paralel.
- Pencarian p95 < 400 ms, LCP halaman publik < 2,5 detik (SSR untuk SEO).
- Order memakai state machine yang ketat, tidak ada status ilegal.
- Coverage test BE ≥ 70% (fokus order dan pembayaran), CI/CD otomatis.

### Success metrics MVP
- Alur end-to-end berjalan di staging: register, provider buat layanan, customer cari, order, bayar (sandbox), provider selesaikan, customer review.
- 0 bug kritikal saat demo, seed data minimal 30 provider.

### Out of scope MVP
Aplikasi mobile, payout otomatis ke provider, sistem dispute kompleks, notifikasi WhatsApp/email, multi-bahasa, rekomendasi berbasis AI.

---

## 2. Desain Sistem

### Peran pengguna

| Peran | Kemampuan |
|---|---|
| **Customer** | Cari jasa, order, chat, bayar, review |
| **Provider** | Kelola profil dan layanan, terima/tolak order, chat, tandai selesai |
| **Admin** | Verifikasi provider, moderasi review, lihat laporan |

Satu akun bisa mengaktifkan mode provider (tidak perlu dua akun).

### Arsitektur

```
 Browser
    │
    ▼
 Next.js (App Router, SSR untuk halaman publik, Tailwind)
    │  REST + JSON (JWT httpOnly cookie)
    ▼
 Node.js API (Fastify/Express + TypeScript)
    ├── Auth & User
    ├── Provider & Service Catalog
    ├── Search (Postgres FTS + pg_trgm + filter geo)
    ├── Order (state machine)
    ├── Payment (Midtrans/Xendit sandbox + webhook)
    ├── Chat (Socket.IO)
    ├── Review & Rating
    └── Admin
    │
    ├── PostgreSQL (Prisma)
    ├── Redis (cache, rate limit, Socket.IO adapter)
    └── Object storage S3-compatible (Cloudflare R2/MinIO) untuk foto
```

### Tech stack

| Layer | Pilihan |
|---|---|
| FE | Next.js 14+ (App Router), TypeScript, Tailwind, TanStack Query, React Hook Form + Zod, next/image |
| BE | Node.js 20, Fastify/Express, TypeScript, Prisma, Zod, Socket.IO, BullMQ (job async) |
| DB | PostgreSQL (+ pg_trgm, opsional PostGIS), Redis |
| Pembayaran | Midtrans Snap atau Xendit (sandbox) |
| Upload | Presigned URL langsung ke object storage |
| Tooling | pnpm monorepo, ESLint, Prettier, Vitest/Jest, Playwright, GitHub Actions, Docker |

### Struktur repo

```
jasakita/
├── apps/
│   ├── web/        # Next.js
│   └── api/        # Node.js
├── packages/
│   └── shared/     # Zod schema, tipe TS, enum status (kontrak FE-BE)
├── docker-compose.yml
└── .github/workflows/
```

### Model data (ringkas)

- **User**: id, name, email, passwordHash, phone, role (`USER | ADMIN`), avatarUrl
- **ProviderProfile**: id, userId, displayName, bio, city, lat, lng, verificationStatus (`PENDING | VERIFIED | REJECTED`), ratingAvg, ratingCount
- **Category**: id, name, slug, parentId
- **Service**: id, providerId, categoryId, title, description, priceType (`FIXED | HOURLY`), price, isActive
- **ServiceImage**: id, serviceId, url, position
- **Availability**: id, providerId, dayOfWeek, startTime, endTime
- **Order**: id, customerId, providerId, serviceId, scheduledAt, address, notes, totalPrice, status
- **Payment**: id, orderId, provider, externalRef, amount, status, paidAt
- **Conversation / Message**: orderId (atau customer+provider), senderId, body, createdAt
- **Review**: id, orderId (unik), rating 1-5, comment, createdAt
- **AuditLog**: aksi admin dan perubahan status order

### State machine order

```
PENDING ──(provider terima)──► ACCEPTED ──(customer bayar)──► PAID ──(provider mulai)──► IN_PROGRESS ──► COMPLETED ──► REVIEWED
   │                              │                            │
   ├─(provider tolak)─► REJECTED  └─(batal)─► CANCELLED        └─(batal + refund manual)─► CANCELLED
   └─(expired 24 jam)─► EXPIRED
```

Transisi divalidasi di BE lewat satu fungsi `transition(order, event, actor)`, setiap transisi dicatat di `AuditLog`.

### Endpoint utama

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/auth/register`, `/login`, `/refresh`, `/logout` | Autentikasi |
| GET/PATCH | `/me` | Profil sendiri |
| POST | `/providers/apply` | Daftar jadi provider |
| GET | `/providers/:id` | Profil publik + layanan + review |
| GET/POST/PATCH/DELETE | `/services`, `/services/:id` | Katalog layanan (provider) |
| GET | `/search/services?q=&category=&city=&lat=&lng=&radius=&minPrice=&maxPrice=&sort=` | Pencarian |
| POST | `/uploads/presign` | URL upload gambar |
| POST | `/orders` | Buat order |
| GET | `/orders`, `/orders/:id` | List/detail (sesuai peran) |
| POST | `/orders/:id/accept`, `/reject`, `/cancel`, `/start`, `/complete` | Transisi status |
| POST | `/orders/:id/pay` | Buat transaksi pembayaran |
| POST | `/webhooks/payment` | Callback gateway (verifikasi signature, idempotent) |
| GET/POST | `/orders/:id/messages` | Chat (plus WebSocket) |
| POST | `/orders/:id/review` | Review (hanya setelah COMPLETED) |
| GET/PATCH | `/admin/providers`, `/admin/reviews` | Verifikasi dan moderasi |

**Konvensi:** response `{ data, error, meta }`, error code konsisten, pagination cursor-based, webhook wajib idempotent.

---

## 3. Tiket

SP = story point. **BE** = backend dev, **FE** = frontend dev, **TL** = team lead.

### Sprint 0 (3 hari): Fondasi

| ID | Tiket | Owner | SP |
|---|---|---|---|
| JK-01 | Setup monorepo pnpm, ESLint, Prettier, Husky | TL | 2 |
| JK-02 | Docker compose (Postgres, Redis, MinIO) | TL | 3 |
| JK-03 | CI GitHub Actions (lint, test, build) | TL | 3 |
| JK-04 | Kontrak API (OpenAPI) + Zod schema + enum status di `packages/shared` | TL + BE | 5 |
| JK-05 | Wireframe low-fi: home, hasil cari, detail layanan, checkout, dashboard | FE + TL | 3 |
| JK-06 | Setup Next.js + Tailwind + design token | FE | 2 |
| JK-07 | Setup API skeleton + Prisma + env config + MSW mock dari OpenAPI | BE + FE | 3 |

### Sprint 1 (Minggu 1-2): Auth, Provider & Katalog

| ID | Tiket | Owner | SP |
|---|---|---|---|
| JK-08 | Schema User, ProviderProfile, Category, Service + migrasi + seed kategori | BE | 3 |
| JK-09 | API auth (register/login/refresh/logout) + RBAC (USER/PROVIDER/ADMIN) | BE | 5 |
| JK-10 | API provider apply + edit profil + availability | BE | 5 |
| JK-11 | API CRUD service + validasi kepemilikan | BE | 5 |
| JK-12 | Presigned upload gambar + validasi tipe/ukuran | BE | 3 |
| JK-13 | Rate limit, error handler global, logging (pino) | BE | 3 |
| JK-14 | Komponen UI dasar (Button, Input, Select, Modal, Toast, Skeleton, Card) | FE | 5 |
| JK-15 | Halaman Login/Register + auth state + protected route | FE | 5 |
| JK-16 | Layout publik (navbar, footer) dan dashboard (sidebar), responsive | FE | 3 |
| JK-17 | Form daftar jadi provider + edit profil + jadwal | FE | 5 |
| JK-18 | Dashboard provider: list, tambah, edit layanan + upload foto | FE | 8 |

### Sprint 2 (Minggu 3-4): Pencarian & Order

| ID | Tiket | Owner | SP |
|---|---|---|---|
| JK-19 | API search: FTS + trigram + filter kategori/harga/kota + sort | BE | 8 |
| JK-20 | Filter jarak (Haversine/PostGIS) + index DB + cache Redis | BE | 5 |
| JK-21 | Schema Order + modul state machine + AuditLog | BE | 5 |
| JK-22 | API order: buat, accept, reject, cancel, expire (job BullMQ) | BE | 8 |
| JK-23 | Validasi slot (cek availability dan bentrok jadwal provider) | BE | 5 |
| JK-24 | Unit test state machine + modul order | BE | 5 |
| JK-25 | Home page (kategori, provider unggulan) dengan SSR | FE | 3 |
| JK-26 | Halaman hasil pencarian: filter, sort, pagination/infinite scroll, URL-synced query | FE | 8 |
| JK-27 | Detail layanan + profil provider publik (SSR, meta SEO) | FE | 5 |
| JK-28 | Form order (pilih tanggal/jam, alamat, catatan) | FE | 5 |
| JK-29 | Halaman "Pesanan saya" (customer) + inbox order (provider) dengan aksi sesuai status | FE | 5 |

### Sprint 3 (Minggu 5-6): Pembayaran, Chat & Review

| ID | Tiket | Owner | SP |
|---|---|---|---|
| JK-30 | Integrasi payment gateway sandbox (create transaction) | BE | 5 |
| JK-31 | Webhook pembayaran: verifikasi signature, idempotent, update status | BE | 5 |
| JK-32 | API start/complete order + hitung ulang rating provider | BE | 3 |
| JK-33 | API review (1 per order, hanya setelah COMPLETED) | BE | 3 |
| JK-34 | Chat: Socket.IO per order, auth socket, riwayat pesan, Redis adapter | BE | 8 |
| JK-35 | Halaman pembayaran + redirect/status polling hasil bayar | FE | 5 |
| JK-36 | UI chat (daftar percakapan, bubble, real-time, indikator belum dibaca) | FE | 8 |
| JK-37 | Form dan tampilan review + rating bintang di kartu layanan | FE | 3 |
| JK-38 | Timeline status order di detail pesanan | FE | 3 |

### Sprint 4 (Minggu 7-8): Admin, Polish & Rilis

| ID | Tiket | Owner | SP |
|---|---|---|---|
| JK-39 | API admin: verifikasi provider, moderasi review, laporan ringkas | BE | 5 |
| JK-40 | Keamanan: helmet, CORS, sanitasi input, cek IDOR di semua endpoint order | BE | 5 |
| JK-41 | Swagger UI + README + seed 30 provider dummy | BE | 3 |
| JK-42 | Health check, error tracking (Sentry), backup DB | BE + TL | 3 |
| JK-43 | Dashboard admin (antrian verifikasi, moderasi review) | FE | 5 |
| JK-44 | Empty/loading/error state, 404/500 page, toast konsisten | FE | 3 |
| JK-45 | Dark mode + aksesibilitas dasar + optimasi gambar | FE | 3 |
| JK-46 | E2E Playwright: register, buat layanan, cari, order, bayar, selesai, review | FE + TL | 8 |
| JK-47 | Deploy staging dan production, domain, env secrets | TL | 5 |
| JK-48 | Performance dan security audit (Lighthouse, N+1, load test search) | TL | 5 |

---

## 4. Aturan Main Tim

**Git flow:** `main` (prod), `develop` (staging), branch fitur `feat/JK-xx-nama`. Commit memakai Conventional Commits.

**Definition of Ready:** tiket punya acceptance criteria, kontrak API disepakati, wireframe tersedia untuk tiket FE.

**Definition of Done:**
- PR ter-review minimal 1 orang (maks ~400 baris).
- Lint dan test hijau di CI.
- Sesuai acceptance criteria dan dites manual di staging.
- OpenAPI/dokumentasi diperbarui.

**Ritme:** daily standup 15 menit, planning di awal sprint, demo + retro di akhir sprint, SLA code review 1 hari kerja.

**Kolaborasi FE-BE:** FE memakai MSW dari OpenAPI sampai endpoint BE siap. Perubahan kontrak lewat PR ke `packages/shared` dan diumumkan di channel tim.

---

## 5. Risiko Utama

| Risiko | Mitigasi |
|---|---|
| Logika pembayaran dan webhook (duplikat, telat, palsu) | Verifikasi signature, idempotency key, status hanya diubah dari webhook, bukan dari klien |
| Status order tidak konsisten | State machine tunggal di BE, test lengkap tiap transisi |
| Akses data order milik orang lain (IDOR) | Cek kepemilikan di setiap endpoint, ada tiket khusus JK-40 |
| Cold start marketplace (data kosong) | Seed 30 provider dan beberapa kategori sejak awal |
| Pencarian lambat saat data bertambah | Index GIN/trigram, cache Redis, load test di JK-48 |
| Upload gambar berbahaya atau terlalu besar | Presigned URL dengan batas ukuran dan tipe, resize di sisi server |
| Scope membengkak | Fitur di luar daftar "Out of scope" masuk backlog v2, tidak masuk sprint berjalan |

**Jika waktu mepet**, urutan yang boleh dipotong: chat (JK-34, JK-36), dark mode (JK-45), filter jarak (JK-20). Alur inti order dan pembayaran tidak boleh dikurangi.

---

## 6. Kapasitas

Total ± **220 SP**. Untuk 1 FE, 1 BE, dan 1 TL, kapasitas realistis sekitar 25-30 SP per orang per sprint, jadi padat tetapi masih layak.

---

## Langkah Berikutnya

1. Acceptance criteria detail per tiket (mulai Sprint 1)
2. Skema Prisma lengkap beserta index pencarian
3. Export tiket ke CSV untuk impor ke Jira/Trello
