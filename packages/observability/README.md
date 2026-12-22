# observability

> Folder ini baru berisi README. Belum ada kode dan belum menjadi package.

Sumber: [`docs/architecture/microservices-architecture.md`](../../docs/architecture/microservices-architecture.md), bagian 1, 2, 4, 13, 16, dan 18.

## Konteks dari dokumen

Dokumen mencantumkan folder ini di struktur monorepo (bagian 4) tanpa menjelaskan isinya. Ketentuan observability yang dibahas dokumen:

- OpenTelemetry + centralized logs/metrics/traces sebagai shared infrastructure (bagian 2).
- Structured logging dengan requestId/correlationId (bagian 13).
- Metrics dan distributed tracing dengan OpenTelemetry (bagian 13).
- Redaction data sensitif pada log. Jangan mencatat password, token, secret, atau data pembayaran sensitif (bagian 13).
- Tahap 0: logging, request ID, health checks. Tahap 3: observability lanjutan dan alerting (bagian 16).

Kode lintas service yang boleh dibagikan dibatasi pada kontrak publik dan tooling (bagian 1).

## Menunggu keputusan TL

- Isi package ini, dan apakah memang akan menjadi package bersama.
- Observability, retention log, dan alerting (daftar ADR, bagian 18).
