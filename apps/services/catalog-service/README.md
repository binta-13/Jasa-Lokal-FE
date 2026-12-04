# catalog-service

> Folder ini baru berisi README. Belum ada kode dan belum menjadi package.

Sumber: [`docs/architecture/microservices-architecture.md`](../../../docs/architecture/microservices-architecture.md), bagian 3, 8, 9, 11, dan 16.

## Tanggung jawab

Kategori dan katalog layanan, deskripsi, atribut layanan (bagian 3).

## Data

Database logis: `jasakita_catalog` (bagian 8). Service lain tidak boleh membaca atau menulis datanya secara langsung.

## Komunikasi

- Dokumen mencantumkan contoh event `catalog.service-updated.v1` (bagian 9), tetapi tidak menyebut producer dan consumer-nya.
- Endpoint HTTP: tidak dibahas dokumen.
- Wajib punya `/health` (liveness) dan `/ready` (readiness) (bagian 13).

## Konfigurasi

- Nama package: menunggu keputusan TL. Bagian 5 hanya mewajibkan nama unik, dan pola contohnya `@jasakita/<nama>-service`.
- Port lokal: 4103 (dari `CATALOG_SERVICE_URL` di contoh env gateway, bagian 11).

## Tahap

Tahap 1, Core transaction (bagian 16).

## Menunggu keputusan TL

- Daftar endpoint dan kontrak HTTP.
- Producer/consumer event yang resmi.
