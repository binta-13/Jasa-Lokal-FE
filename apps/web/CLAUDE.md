# JasaKita (konteks Frontend)

Marketplace jasa lokal: customer cari, pesan, bayar, selesai, review. Detail lengkap ada di `docs/kickoff.md`. Baca bagian desain sistem dan tiket FE sebelum mengerjakan tiket `JK-xx`.

**Peran saya: Frontend.** Ruang kerja utama adalah `apps/web`.

## Batas kerja (penting)

- **Hanya ubah file di `apps/web`.** Jangan menyentuh `apps/api-gateway`, `apps/services/*`, `docker-compose.yml`, atau workflow CI kecuali diminta eksplisit.
- **`packages/contracts` adalah kontrak FE-BE.** Boleh dibaca dan dipakai. Perubahan hanya lewat PR terpisah dan harus diumumkan ke tim. Jangan mengubahnya sambil mengerjakan tiket UI.
- **Jangan membuat ulang tipe atau schema** yang sudah ada di `packages/contracts`. Import dari sana.
- Jika kontrak API terasa kurang atau salah, **berhenti dan laporkan**, jangan mengarang endpoint atau field.
- Kerjakan hanya tiket yang diminta. Tidak ada refactor atau fitur tambahan di luar tiket.

## Stack FE

- Next.js 14+ (App Router), TypeScript strict
- Tailwind CSS v4 dengan design token (lihat `@theme` di `src/styles/globals.css` dan CSS variables di `:root`)
- TanStack Query untuk data dari API
- React Hook Form + Zod untuk form (schema dari `packages/contracts` bila ada)
- `next/image` untuk semua gambar
- Socket.IO client untuk chat (Sprint 3)
- Tes: Vitest + Testing Library untuk komponen, Playwright untuk E2E
- Mock API: **MSW** dari OpenAPI, dipakai sampai endpoint BE siap

## Perintah umum

Sesuaikan jika script berubah.

```bash
pnpm install
pnpm --filter @jasakita/web dev
pnpm --filter @jasakita/web lint
pnpm --filter @jasakita/web test
pnpm --filter @jasakita/web build
pnpm --filter @jasakita/web test:e2e
```

## Struktur `apps/web` (acuan)

```
apps/web/
├── src/
│   ├── app/                # route App Router
│   │   ├── (public)/       # home, cari, detail layanan, profil provider
│   │   ├── (auth)/         # login, register
│   │   └── (dashboard)/    # customer, provider, admin
│   ├── components/
│   │   ├── ui/             # Button, Input, Select, Modal, Toast, Skeleton, Card
│   │   └── features/       # komponen per fitur (order, chat, review, ...)
│   ├── lib/
│   │   ├── api/            # fetch client, query keys, hooks TanStack Query
│   │   └── utils/
│   ├── mocks/              # handler MSW
│   └── styles/
└── public/
```

Struktur ini boleh disesuaikan, tetapi konsisten dan jangan memindahkan banyak file tanpa diminta.

## Konvensi komponen dan halaman

- **Server Component by default.** Gunakan `"use client"` hanya jika perlu state, effect, atau event handler.
- **Halaman publik** (home, hasil cari, detail layanan, profil provider) memakai SSR dan wajib punya metadata SEO (`generateMetadata`). Target LCP < 2,5 detik.
- **Setiap halaman dan komponen yang memuat data harus menangani tiga kondisi:** loading (Skeleton), kosong, dan error (pesan jelas + aksi coba lagi). Jangan menunda ini ke akhir proyek.
- **Data fetching:** lewat hooks TanStack Query di `lib/api`. Query key terpusat. Jangan `fetch` langsung di komponen.
- **Form:** React Hook Form + Zod. Tampilkan error per field dan nonaktifkan tombol saat submit.
- **State di URL:** filter, sort, dan pagination halaman pencarian harus tersinkron dengan query string.
- **Styling:** utility class Tailwind dan design token. Hindari warna atau ukuran hardcoded di luar token.
- **Aksesibilitas dasar:** elemen semantik, label form, fokus terlihat, `alt` pada gambar, kontras memadai.
- **Responsive** mobile-first. Uji di lebar sekitar 375 px dan desktop.
- **Penamaan:** file `kebab-case`, komponen `PascalCase`, hooks diawali `use`.
- Hindari `any`. Jangan tinggalkan `console.log` di kode yang di-commit.

## Aturan keamanan di sisi FE

- Auth memakai **JWT di cookie httpOnly** yang dipasang BE (keputusan TL, JK-15e, menggantikan JK-15d). Semua request memakai `credentials: "include"`, tanpa header `Authorization`. Jangan simpan token di `localStorage` atau state JS. Request yang mengubah cookie sesi (refresh, login, register, logout) wajib lewat `withAuthLock` di `src/lib/api/client.ts`, karena refresh paralel membuat BE mencabut semua sesi user.
- **Jangan percaya UI sebagai kontrol akses.** Menyembunyikan tombol tidak menggantikan cek di BE, tetapi tetap tampilkan aksi sesuai peran dan status order.
- **Status pembayaran tidak boleh ditentukan dari klien.** Setelah redirect dari gateway, lakukan polling status ke API dan tampilkan hasil dari server.
- Jangan render HTML mentah dari input pengguna (`dangerouslySetInnerHTML`) tanpa sanitasi.

## Status order (untuk UI)

```
PENDING -> ACCEPTED -> PAID -> IN_PROGRESS -> COMPLETED -> REVIEWED
PENDING -> REJECTED | EXPIRED
ACCEPTED -> CANCELLED
PAID -> CANCELLED
```

Aksi yang tampil di UI mengikuti status dan peran (customer atau provider). Gunakan enum dari `packages/contracts`, jangan menulis string status manual.

## Alur Git

- Branch: `main` (prod), `develop` (staging), fitur `feat/JK-xx-nama-singkat`.
- Commit pakai Conventional Commits, contoh: `feat(web): add login page (JK-15)`.
- PR maksimal sekitar 400 baris, satu tiket per PR.

## Cara mengerjakan tiket

1. Baca tiket di `docs/kickoff.md` dan cek wireframe terkait. **Tiket FE tanpa wireframe belum siap dikerjakan.**
2. Untuk tiket kompleks, buat rencana dulu dan tunggu persetujuan sebelum menulis kode.
3. Bangun UI dengan MSW jika endpoint BE belum ada, sesuai kontrak OpenAPI.
4. Jalankan `pnpm --filter @jasakita/web lint` dan `pnpm --filter @jasakita/web test` (dan `build` bila relevan) sebelum menyatakan selesai.
5. Di akhir, ringkas: file yang diubah, asumsi yang diambil, dan hal yang perlu saya cek manual di browser.

## Di luar scope MVP

Jangan dikerjakan kecuali diminta: aplikasi mobile, multi-bahasa, notifikasi WhatsApp/email, rekomendasi berbasis AI.

## Prioritas jika waktu mepet

Alur inti (auth, katalog, pencarian, order, pembayaran) tidak boleh dikurangi. Yang boleh ditunda: UI chat (JK-36), dark mode (JK-45).
