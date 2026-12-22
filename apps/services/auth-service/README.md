# auth-service

> Folder ini baru berisi README. Belum ada kode dan belum menjadi package.

Sumber: [`docs/architecture/microservices-architecture.md`](../../../docs/architecture/microservices-architecture.md), bagian 3, 5, 8, 9, 11, 16, dan 18.

## Tanggung jawab

Registrasi, login, session/refresh token, credential, role dan identity (bagian 3).

## Data

Database logis: `jasakita_auth` (bagian 8). Service lain tidak boleh membaca atau menulis datanya secara langsung.

## Komunikasi

- Dokumen mencantumkan contoh event `identity.user-registered.v1` (bagian 9), tetapi tidak menyebut producer dan consumer-nya.
- Endpoint HTTP: tidak dibahas dokumen.
- Wajib punya `/health` (liveness) dan `/ready` (readiness) (bagian 13).

## Konfigurasi

- Nama package: `@jasakita/auth-service` (bagian 5).
- Port lokal: 4101 (dari `AUTH_SERVICE_URL` di contoh env gateway, bagian 11).

## Tahap

Tahap 1, Core transaction (bagian 16).

## Menunggu keputusan TL

- Daftar endpoint dan kontrak HTTP.
- Producer/consumer event yang resmi.
- Auth antar-service dan identity propagation (daftar ADR, bagian 18).
