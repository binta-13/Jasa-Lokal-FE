# chat-service

> Folder ini baru berisi README. Belum ada kode dan belum menjadi package.

Sumber: [`docs/architecture/microservices-architecture.md`](../../../docs/architecture/microservices-architecture.md), bagian 3, 8, dan 16.

## Tanggung jawab

Conversation, message, attachment metadata, realtime delivery (bagian 3).

## Data

Database logis: `jasakita_chat` (bagian 8). Service lain tidak boleh membaca atau menulis datanya secara langsung.

## Komunikasi

- Endpoint HTTP, protokol realtime, dan event: tidak dibahas dokumen.
- Wajib punya `/health` (liveness) dan `/ready` (readiness) (bagian 13).

## Konfigurasi

- Nama package: menunggu keputusan TL. Bagian 5 hanya mewajibkan nama unik, dan pola contohnya `@jasakita/<nama>-service`.
- Port lokal: tidak dibahas dokumen.

## Tahap

Tahap 3, Realtime dan operations (bagian 16).

## Menunggu keputusan TL

- Teknologi dan protokol realtime delivery.
- Daftar endpoint, kontrak, dan event.
- Port lokal.
