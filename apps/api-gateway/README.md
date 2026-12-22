# api-gateway (BFF)

> Folder ini baru berisi README. Belum ada kode dan belum menjadi package.

Sumber: [`docs/architecture/microservices-architecture.md`](../../docs/architecture/microservices-architecture.md), bagian 2, 6, 11, 13, 17, dan 18.

## Peran

Satu-satunya entry point publik untuk API aplikasi, kecuali endpoint internal/operasional yang sengaja dibatasi (bagian 6). Gateway tidak menyimpan business logic domain (bagian 1 dan 17).

## Tanggung jawab

- Routing request ke service yang tepat.
- Validasi autentikasi awal dan meneruskan identity context secara aman.
- Rate limiting dan request size limit.
- CORS, security headers, request/correlation ID.
- Response composition ringan untuk kebutuhan layar frontend.
- Timeout dan penanganan kegagalan upstream.

## Bukan tanggung jawab gateway

- Menghitung total harga order.
- Menentukan apakah order boleh berpindah status.
- Mengubah status pembayaran.
- Menentukan eligibility review.
- Menjalankan query langsung ke database domain service.

Autentikasi di gateway bukan pengganti authorization di service pemilik resource (bagian 13).

## Konfigurasi (contoh dari dokumen, bagian 11)

```
NODE_ENV=development
PORT=4000
WEB_ORIGIN=http://localhost:3000
AUTH_SERVICE_URL=http://localhost:4101
PROVIDER_SERVICE_URL=http://localhost:4102
CATALOG_SERVICE_URL=http://localhost:4103
ORDER_SERVICE_URL=http://localhost:4104
PAYMENT_SERVICE_URL=http://localhost:4105
```

Nama package: `@jasakita/api-gateway` (bagian 5).

## Route

Dokumen hanya memberi satu contoh ilustrasi (`GET /api/orders/:id` diteruskan ke order-service), bukan daftar route resmi.

## Menunggu keputusan TL

- Daftar route publik dan pemetaannya ke service.
- Auth antar-service dan identity propagation (masuk daftar ADR, bagian 18).
- HTTP client standar, allowlist header, dan error mapping (disebut perlu, tetapi belum ditentukan).
