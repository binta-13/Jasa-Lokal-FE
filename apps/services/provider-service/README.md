# provider-service

> Folder ini baru berisi README. Belum ada kode dan belum menjadi package.

Sumber: [`docs/architecture/microservices-architecture.md`](../../../docs/architecture/microservices-architecture.md), bagian 3, 8, 9, 11, 14, dan 16.

## Tanggung jawab

Profil penyedia, verifikasi, lokasi, jam kerja, availability (bagian 3).

## Data

Database logis: `jasakita_provider` (bagian 8). Service lain tidak boleh membaca atau menulis datanya secara langsung.

## Komunikasi

- Dokumen mencantumkan contoh event `provider.profile-approved.v1` (bagian 9), tetapi tidak menyebut producer dan consumer-nya.
- Endpoint HTTP: tidak dibahas dokumen.
- Wajib punya `/health` (liveness) dan `/ready` (readiness) (bagian 13).

## Konfigurasi

- Nama package: menunggu keputusan TL. Bagian 5 hanya mewajibkan nama unik, dan pola contohnya `@jasakita/<nama>-service`.
- Port lokal: 4102 (dari `PROVIDER_SERVICE_URL` di contoh env gateway, bagian 11).

## Test prioritas

Provider availability conflict (bagian 14).

## Tahap

Tahap 1, Core transaction (bagian 16).

## Menunggu keputusan TL

- Daftar endpoint dan kontrak HTTP.
- Producer/consumer event yang resmi.
- Alur verifikasi provider antara service ini dan admin-service.
