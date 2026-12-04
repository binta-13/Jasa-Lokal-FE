# order-service

> Folder ini baru berisi README. Belum ada kode dan belum menjadi package.

Sumber: [`docs/architecture/microservices-architecture.md`](../../../docs/architecture/microservices-architecture.md), bagian 3, 4, 5, 8, 9, 11, 13, 14, 16, dan 18.

## Tanggung jawab

Pembuatan order, lifecycle/state machine, harga snapshot, audit log order (bagian 3).

- Menyimpan snapshot nama layanan, harga, dan identitas pihak saat order dibuat. Tidak ada join lintas database (bagian 3).
- Menerima hasil pembayaran melalui event/API yang tervalidasi. Pemilik status transaksi pembayaran adalah payment-service (bagian 3).
- Perubahan status order hanya melalui use case/state machine milik order-service (bagian 13).

## Data

Database logis: `jasakita_order` (bagian 8). Service lain tidak boleh membaca atau menulis datanya secara langsung.

## Komunikasi

Alur order-payment di dokumen (bagian 9):

1. order-service membuat order, lalu menyimpan order dan outbox event dalam satu transaksi database.
2. Outbox publisher menerbitkan `order.created.v1`.
3. payment-service menerbitkan `payment.succeeded.v1` atau `payment.failed.v1`.
4. order-service mengonsumsi event tersebut dan menjalankan validasi transisi status order.

Contoh event lain dengan namespace `order` di dokumen: `order.accepted.v1`, `order.completed.v1`. Dokumen tidak menyebut consumer-nya.

Endpoint HTTP: tidak dibahas dokumen. Contoh gateway di bagian 6 (`/internal/orders/:id`) hanya ilustrasi. Wajib punya `/health` (liveness) dan `/ready` (readiness) (bagian 13).

## Konfigurasi (contoh dari dokumen, bagian 11)

```
NODE_ENV=development
PORT=4104
DATABASE_URL=postgresql://order_user:local_password@localhost:5432/jasakita_order
REDIS_URL=redis://localhost:6379
MESSAGE_BROKER_URL=amqp://jasakita:local_password@localhost:5672
PAYMENT_SERVICE_URL=http://localhost:4105
```

Nama package: `@jasakita/order-service` (bagian 5). Contoh struktur internal service ada di bagian 4.

## Test prioritas (bagian 14)

Ownership check, transisi status order, saga order-payment dan kompensasi, idempotency consumer event.

## Tahap

Tahap 1, Core transaction (bagian 16).

## Menunggu keputusan TL

- Daftar status dan transisi final. Dokumen menyebut status awal `PENDING_PAYMENT`, sedangkan state machine di `docs/kickoff.md` dimulai dari `PENDING`.
- Saga order-payment dan kompensasi (daftar ADR, bagian 18).
- Daftar endpoint dan kontrak HTTP.
