# Deploy web ke Vercel

Hanya untuk `apps/web`. Backend di-deploy terpisah.

## Setup awal

1. Di Vercel, pilih **Add New > Project**, lalu import repo GitHub ini.
2. Isi pengaturan berikut. Install, Build, dan Output Command dibiarkan default.

   | Pengaturan | Nilai |
   |---|---|
   | Root Directory | `apps/web` |
   | Framework | Next.js (dari `apps/web/vercel.json`) |
   | Include files outside the root directory | Aktif (default, dibutuhkan workspace pnpm) |
   | Production Branch | `main` |

3. Isi environment variables sebelum deploy pertama:

   | Nama | Production | Preview | Keterangan |
   |---|---|---|---|
   | `NEXT_PUBLIC_API_URL` | URL gateway produksi | URL gateway staging | Harus HTTPS, tanpa path `/api/v1` |
   | `NEXT_PUBLIC_API_PROXY` | `enabled` | `enabled` | Lihat [Proxy API](#proxy-api). Kosongkan bila web dan API satu domain induk |
   | `ENABLE_EXPERIMENTAL_COREPACK` | `1` | `1` | Agar versi pnpm mengikuti `packageManager` |

Setelah itu, push ke `main` menghasilkan deploy produksi. Push ke `develop` dan branch lain menghasilkan deploy preview.

- Variabel `NEXT_PUBLIC_*` ditanam saat build. Setelah mengubahnya, wajib **Redeploy**.
- Selama BE belum punya URL publik, kosongkan `NEXT_PUBLIC_API_URL` (jangan isi `localhost`). Build tetap lolos, tetapi halaman yang memuat data gagal memuat.
- `NEXT_PUBLIC_API_MOCKING` tidak berpengaruh di Vercel: MSW hanya jalan di `next dev`.

## Proxy API

Dengan `NEXT_PUBLIC_API_PROXY=enabled`, browser memanggil `/api/v1/...` di domain web, lalu Next.js meneruskannya ke `NEXT_PUBLIC_API_URL`. Cookie sesi menjadi milik domain web, sehingga login bisa jalan di `*.vercel.app` tanpa domain sendiri. SSR tetap memanggil API langsung.

Syarat dari backend:

- Cookie sesi **tanpa atribut `Domain`**. Path cookie yang ada (`/` dan `/api/v1/auth`) sudah cocok.
- Bila BE memeriksa header `Origin`, izinkan domain web.
- Rate limit per IP jangan memakai IP koneksi langsung, karena semua request browser datang dari Vercel.

Socket.IO (chat) tidak lewat proxy ini dan perlu keputusan terpisah.

## Tanpa proxy

Browser memanggil API langsung, jadi backend harus memenuhi syarat berikut.

- **Domain:** pakai domain induk yang sama, misalnya `app.contoh.id` dan `api.contoh.id`. Dengan domain bawaan `*.vercel.app`, cookie API menjadi cookie pihak ketiga: butuh `SameSite=None; Secure` dan tetap diblokir sebagian browser (mis. Safari), sehingga login gagal.
- **CORS:** izinkan origin web secara persis (bukan `*`) dan kirim `Access-Control-Allow-Credentials: true`.
- **Staging:** pasang domain tetap untuk branch `develop` di **Settings > Domains**. URL preview per branch berubah-ubah, jadi login di sana umumnya tidak jalan.

## Cek setelah deploy

- Log build memakai pnpm sesuai `packageManager`. Cek juga versi Node: `engines` (`>=20.9`) mengizinkan versi yang lebih baru daripada Node 24 di CI.
- `/` dan `/cari` terbuka, dan `/cari` menampilkan data dari API.
- Login, muat ulang `/dashboard`, lalu logout. Pastikan tidak ada error CORS di console.

## Rollback

Di **Deployments**, pilih deploy produksi sebelumnya, lalu **Instant Rollback**.
