# payment-service

> Folder ini baru berisi README. Belum ada kode dan belum menjadi package.

Sumber: [`docs/architecture/microservices-architecture.md`](../../../docs/architecture/microservices-architecture.md), bagian 3, 5, 8, 9, 10, 11, 13, 14, 16, dan 18.

## Tanggung jawab

Payment intent, transaksi pembayaran, webhook, refund dan rekonsiliasi (bagian 3).

- Satu-satunya pemilik status transaksi pembayaran (bagian 3).
- Webhook payment wajib verifikasi signature dan idempotency (bagian 13).
- Jangan percaya nominal atau status pembayaran dari frontend (bagian 13).
- Idempotency key untuk operasi pembayaran dan consumer event (bagian 13).

## Data

Database logis: `jasakita_payment` (bagian 8). Service lain tidak boleh membaca atau menulis datanya secara langsung.

## Komunikasi

Alur order-payment di dokumen (bagian 9):

1. Menerima `order.created.v1` dan membuat payment intent secara idempotent.
2. Payment provider mengirim webhook ke payment-service.
3. Memverifikasi signature, memproses event secara idempotent, lalu menerbitkan `payment.succeeded.v1` atau `payment.failed.v1`.

Contoh payload schema `payment.succeeded.v1` ada di bagian 10, tetapi hanya sebagai contoh dan belum menjadi kontrak resmi.

Endpoint HTTP (termasuk path webhook): tidak dibahas dokumen. Wajib punya `/health` (liveness) dan `/ready` (readiness) (bagian 13).

## Konfigurasi

- Nama package: `@jasakita/payment-service` (bagian 5).
- Port lokal: 4105 (dari `PAYMENT_SERVICE_URL` di contoh env, bagian 11).

## Test prioritas (bagian 14)

Signature webhook dan duplicate delivery, saga order-payment dan kompensasi.

## Tahap

Tahap 1, Core transaction (bagian 16).

## Menunggu keputusan TL

- Payment provider dan keamanan webhook (daftar ADR, bagian 18).
- Path endpoint webhook dan kontrak HTTP.
- Saga order-payment dan kompensasi (daftar ADR, bagian 18).
