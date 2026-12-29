# JasaKita

Marketplace jasa lokal: customer cari, pesan, bayar, selesai, review. Provider punya profil dan katalog layanan. Admin verifikasi provider dan moderasi konten.

Detail lengkap (goals, desain sistem, tiket, aturan tim) ada di `docs/kickoff.md`. Baca file itu sebelum mengerjakan tiket `JK-xx`.

## Stack

- **Monorepo:** pnpm workspace
- **Web (`apps/web`):** Next.js 14+ (App Router), TypeScript, Tailwind, TanStack Query, React Hook Form + Zod, next/image
- **API (`apps/api-gateway`, `apps/services/*`):** Node.js 20, **Fastify**, TypeScript, Prisma, Zod, Socket.IO, BullMQ
- **Data:** PostgreSQL (+ pg_trgm), Redis, object storage S3-compatible (MinIO untuk lokal)
- **Pembayaran:** **Midtrans** Snap (sandbox)
- **Pencarian jarak:** **Haversine** untuk MVP (PostGIS ditunda)
- **Tooling:** ESLint, Prettier, Husky, Vitest, Playwright, GitHub Actions, Docker

> Keputusan Fastify, Midtrans, dan Haversine sudah final. Jangan ganti tanpa konfirmasi.

## Struktur repo

```
jasakita/
├── apps/
│   ├── web/            # Next.js (@jasakita/web)
│   ├── api-gateway/    # README saja, belum ada kode
│   └── services/       # *-service: auth, provider, catalog, search, order,
│                       # payment, chat, review, admin, notification (README saja)
├── packages/
│   ├── contracts/      # @jasakita/contracts: Zod schema, tipe, event (kontrak FE-BE)
│   ├── observability/  # README saja
│   ├── config/         # README saja
│   └── tooling/        # README saja
├── infra/              # docker, k8s, scripts
├── docs/               # kickoff.md, architecture, api, decisions, runbooks
├── .github/workflows/
├── docker-compose.yml  # Postgres, Redis, RabbitMQ, MinIO (kerangka awal)
├── pnpm-workspace.yaml
└── tsconfig.base.json
```

Arsitektur microservices: `docs/architecture/microservices-architecture.md`.

## Perintah umum

Sesuaikan jika script berubah.

```bash
pnpm install
docker compose up -d        # Postgres, Redis, RabbitMQ, MinIO
pnpm dev:web                # jalankan web
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm --filter @jasakita/web test:e2e  # Playwright
```

Perintah Prisma (migrate, seed) menunggu keputusan TL: belum ditentukan service mana yang memegang skema database.

## Aturan arsitektur (wajib dipatuhi)

1. **Kontrak API ada di `packages/contracts`.** Zod schema, tipe, dan enum status didefinisikan di sana, lalu dipakai FE dan BE. Jangan duplikasi tipe di `apps/`. Perubahan kontrak harus memperbarui OpenAPI juga.
2. **Status order hanya berubah lewat `transition(order, event, actor)`.** Jangan `UPDATE` kolom `status` langsung. Setiap transisi dicatat di `AuditLog`.
3. **Status pembayaran hanya diubah dari webhook gateway**, tidak pernah dari request klien. Webhook wajib verifikasi signature dan idempotent.
4. **Cek kepemilikan di setiap endpoint order dan chat** (cegah IDOR). Customer hanya akses order miliknya, provider hanya order untuk layanannya.
5. **Validasi semua input dengan Zod** di batas API. Jangan percaya data dari klien.
6. **Auth:** JWT di cookie httpOnly (keputusan TL, JK-15e, menggantikan JK-15d). Login/register/refresh memasang cookie `jk_access_token` (path `/`, 15 menit) dan `jk_refresh_token` (path `/api/v1/auth`, 7 hari, dirotasi, sekali pakai); body hanya berisi `user` dan `expiresIn`, tanpa token. Refresh token lama yang dipakai ulang mencabut semua sesi user. Web memakai `credentials: "include"` tanpa header `Authorization` dan tidak menyimpan token di JS. Peran: `USER`, `PROVIDER` (mode provider pada akun yang sama), `ADMIN`.
7. **Upload gambar** lewat presigned URL dengan batas ukuran dan tipe file.

### State machine order

```
PENDING -> ACCEPTED -> PAID -> IN_PROGRESS -> COMPLETED -> REVIEWED
PENDING -> REJECTED | EXPIRED (24 jam)
ACCEPTED -> CANCELLED
PAID -> CANCELLED (refund manual)
```

Review hanya boleh dibuat setelah `COMPLETED`, satu per order.

## Konvensi kode

- **Response API:** `{ data, error, meta }`. Error code konsisten. Pagination berbasis cursor.
- **TypeScript strict.** Hindari `any`. Gunakan `unknown` lalu persempit tipe.
- **Penamaan:** file `kebab-case`, komponen React `PascalCase`, variabel `camelCase`.
- **Logging:** pino di API. Jangan `console.log` di kode yang di-commit.
- **Test:** coverage BE minimal 70%, fokus modul order dan pembayaran. Tiap transisi state machine harus punya test.
- Jangan tambahkan dependency baru tanpa alasan jelas. Sebutkan alasannya di ringkasan perubahan.

## Alur kerja Git

- Branch: `main` (prod), `develop` (staging), fitur `feat/JK-xx-nama-singkat`.
- Commit pakai **Conventional Commits**, contoh: `feat(api): add order accept endpoint (JK-22)`.
- PR maksimal sekitar 400 baris, satu tiket per PR.

## Cara mengerjakan tiket

1. Baca tiket terkait di `docs/kickoff.md` dan bagian desain yang relevan.
2. Untuk tiket kompleks, **buat rencana dulu** dan tunggu persetujuan sebelum menulis kode.
3. Kerjakan **hanya** tiket yang diminta. Jangan menyentuh tiket lain atau melakukan refactor yang tidak diminta.
4. Jalankan `pnpm lint` dan `pnpm test` sebelum menyatakan selesai.
5. Perbarui OpenAPI/dokumentasi jika endpoint atau kontrak berubah.
6. Di akhir, ringkas: file yang diubah, keputusan yang diambil, dan hal yang perlu saya cek manual.

## Di luar scope MVP

Jangan dikerjakan kecuali diminta eksplisit: aplikasi mobile, payout otomatis ke provider, sistem dispute kompleks, notifikasi WhatsApp/email, multi-bahasa, rekomendasi berbasis AI.

## Prioritas jika waktu mepet

Alur inti (auth, katalog, pencarian, order, pembayaran) tidak boleh dikurangi. Yang boleh ditunda: chat (JK-34, JK-36), dark mode (JK-45), filter jarak (JK-20).
