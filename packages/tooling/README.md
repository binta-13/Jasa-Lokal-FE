# tooling

> Folder ini baru berisi README. Belum ada kode dan belum menjadi package.

Sumber: [`docs/architecture/microservices-architecture.md`](../../docs/architecture/microservices-architecture.md), bagian 1, 4, 5, dan 15.

## Konteks dari dokumen

Dokumen mencantumkan folder ini di struktur monorepo (bagian 4) tanpa menjelaskan isinya. Yang terkait:

- Kode lintas service yang boleh dibagikan dibatasi pada kontrak publik dan **tooling** (bagian 1).
- Contoh root `package.json` memakai Prettier dan TypeScript sebagai devDependencies, dengan script `format` dan `format:check` (bagian 5).
- Pipeline setiap service minimal menjalankan install dari lockfile, lint, typecheck, test, contract test, dan build (bagian 15).

## Menunggu keputusan TL

- Isi package ini (misalnya konfigurasi ESLint, Prettier, atau tsconfig bersama). Dokumen tidak merinci.
