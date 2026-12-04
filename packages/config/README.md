# config

> Folder ini baru berisi README. Belum ada kode dan belum menjadi package.

Sumber: [`docs/architecture/microservices-architecture.md`](../../docs/architecture/microservices-architecture.md), bagian 1, 4, 11, dan 13.

## Konteks dari dokumen

Dokumen mencantumkan folder ini di struktur monorepo (bagian 4) tanpa menjelaskan isinya. Ketentuan konfigurasi yang dibahas dokumen:

- Setiap service punya environment schema sendiri dan memvalidasi konfigurasi saat startup (bagian 11).
- Simpan `.env.example` per aplikasi/service. Jangan commit `.env` asli. Jangan memakai credential contoh di staging/production (bagian 11).
- Secret dikelola lewat secret manager atau environment secrets CI/CD (bagian 11). Secret management dan rotasi credential (bagian 13).

Kode lintas service yang boleh dibagikan dibatasi pada kontrak publik dan tooling (bagian 1).

## Menunggu keputusan TL

- Isi package ini, dan apakah memang akan menjadi package bersama (misalnya helper validasi env), mengingat setiap service memegang schema env-nya sendiri.
