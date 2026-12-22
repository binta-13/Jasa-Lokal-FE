# review-service

> Folder ini baru berisi README. Belum ada kode dan belum menjadi package.

Sumber: [`docs/architecture/microservices-architecture.md`](../../../docs/architecture/microservices-architecture.md), bagian 3, 8, 9, 14, dan 16.

## Tanggung jawab

Rating dan review yang merujuk order selesai (bagian 3).

- Memvalidasi kelayakan review melalui kontrak/event dari order, bukan query langsung ke `order_db` (bagian 3).

## Data

Database logis: `jasakita_review` (bagian 8). Service lain tidak boleh membaca atau menulis datanya secara langsung.

## Komunikasi

- Dokumen mencantumkan contoh event `review.created.v1` (bagian 9), tetapi tidak menyebut consumer-nya.
- Endpoint HTTP: tidak dibahas dokumen.
- Wajib punya `/health` (liveness) dan `/ready` (readiness) (bagian 13).

## Konfigurasi

- Nama package: menunggu keputusan TL. Bagian 5 hanya mewajibkan nama unik, dan pola contohnya `@jasakita/<nama>-service`.
- Port lokal: tidak dibahas dokumen.

## Test prioritas

Review hanya setelah order selesai (bagian 14).

## Tahap

Tahap 2, Customer experience (bagian 16).

## Menunggu keputusan TL

- Event order mana yang dipakai untuk validasi kelayakan review.
- Daftar endpoint dan kontrak HTTP.
- Port lokal.
