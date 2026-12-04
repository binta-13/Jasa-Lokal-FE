# notification-service

> Folder ini baru berisi README. Belum ada kode dan belum menjadi package.

Sumber: [`docs/architecture/microservices-architecture.md`](../../../docs/architecture/microservices-architecture.md), bagian 3, 8, 9, dan 16. Catatan scope dari `docs/kickoff.md`.

## Tanggung jawab

Email/push/in-app notification dan delivery status (bagian 3).

## Catatan scope

`docs/kickoff.md` menyebut **notifikasi WhatsApp/email di luar scope MVP**. Kanal email yang disebut dokumen arsitektur bertentangan dengan batasan itu untuk MVP.

## Data

Database logis: `jasakita_notification` (bagian 8). Service lain tidak boleh membaca atau menulis datanya secara langsung.

## Komunikasi

- Mengirim notifikasi berdasarkan event (alur order-payment, bagian 9). Dokumen tidak menyebut event mana yang dikonsumsi.
- Endpoint HTTP: tidak dibahas dokumen.
- Wajib punya `/health` (liveness) dan `/ready` (readiness) (bagian 13).

## Konfigurasi

- Nama package: menunggu keputusan TL. Bagian 5 hanya mewajibkan nama unik, dan pola contohnya `@jasakita/<nama>-service`.
- Port lokal: tidak dibahas dokumen.

## Tahap

Tahap 2, Customer experience (bagian 16).

## Menunggu keputusan TL

- Kanal notifikasi untuk MVP (email bertentangan dengan out of scope di kickoff).
- Event yang dikonsumsi.
- Daftar endpoint dan kontrak HTTP.
- Port lokal.
