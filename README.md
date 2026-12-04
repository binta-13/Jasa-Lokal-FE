# JasaKita

Marketplace jasa lokal: customer mencari, memesan, membayar, lalu mereview jasa. Provider punya profil dan katalog layanan. Admin memverifikasi provider dan memoderasi konten.

Monorepo pnpm. Detail produk dan tiket ada di `docs/kickoff.md`, arsitektur di `docs/architecture/microservices-architecture.md`.

## Struktur

```
apps/
  web/                 Next.js (@jasakita/web)
  api-gateway/         README saja, belum ada kode
  services/*-service   README saja, belum ada kode
packages/
  contracts/           @jasakita/contracts: kontrak HTTP, event, schema Zod
  observability/       README saja
  config/              README saja
  tooling/             README saja
infra/                 docker, k8s, scripts
docs/                  kickoff, architecture, api, decisions, runbooks
```

## Prasyarat

- Node.js >= 20.9
- pnpm 12.26.0 (lihat `packageManager` di `package.json`)
- Docker (untuk infrastruktur lokal)

## Perintah

```bash
pnpm install              # dari root
docker compose up -d      # Postgres, Redis, RabbitMQ, MinIO (kredensial lokal saja)
pnpm dev:web              # jalankan web
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

Untuk satu package: `pnpm --filter @jasakita/web <script>`.
