# search-service

> Folder ini baru berisi README. Belum ada kode dan belum menjadi package.

Sumber: [`docs/architecture/microservices-architecture.md`](../../../docs/architecture/microservices-architecture.md), bagian 3, 8, dan 16.

## Tanggung jawab

Index pencarian, filter, geospatial query, sinkronisasi read model dari event (bagian 3).

## Data

- Database logis: `jasakita_search` (bagian 8).
- Service ini boleh menyimpan salinan data untuk kebutuhan pencarian. Data itu adalah read model yang dibangun dari event, bukan database utama domain lain (bagian 3).

## Komunikasi

- Membangun read model dari event. Dokumen tidak menyebut event mana yang dikonsumsi.
- Endpoint HTTP: tidak dibahas dokumen.
- Wajib punya `/health` (liveness) dan `/ready` (readiness) (bagian 13).

## Konfigurasi

- Nama package: menunggu keputusan TL. Bagian 5 hanya mewajibkan nama unik, dan pola contohnya `@jasakita/<nama>-service`.
- Port lokal: tidak dibahas dokumen.

## Tahap

Tahap 2, Customer experience (bagian 16).

## Menunggu keputusan TL

- Daftar endpoint dan kontrak HTTP.
- Event yang dikonsumsi untuk membangun read model.
- Port lokal.
