# Larisin

Pre-order untuk UMKM homemade F&B: satu link di bio, pesanan rapi per tanggal kirim.
Dipersembahkan oleh [bitbaki.com](https://bitbaki.com).

- Spesifikasi: [docs/spec.md](docs/spec.md)
- Rencana implementasi: [docs/plan.md](docs/plan.md)
- Konteks produk untuk desain UI: [PRODUCT.md](PRODUCT.md) · sistem visual: [DESIGN.md](DESIGN.md)
- Rilis & mendaftarkan toko: [docs/deploy.md](docs/deploy.md)

## Menjalankan secara lokal

Butuh Node 22 dan Docker.

```bash
npm install
cp .env.example .env.local
npm run db -- start      # Supabase lokal (Postgres, Auth, Storage)
npm run dev              # http://localhost:3000
```

Data demo: toko `http://localhost:3000/dapur-demo`, owner `owner@demo.larisin.id` / `demo12345`
(masuk di `/masuk`).

## Perintah

| Perintah                             | Fungsi                                                            |
| ------------------------------------ | ----------------------------------------------------------------- |
| `npm run check`                      | Lint + typecheck + unit test                                      |
| `npm test`                           | Unit test (Vitest)                                                |
| `npm run test:db`                    | Integration test ke Supabase lokal                                |
| `npm run e2e`                        | E2E di viewport HP (Playwright, butuh Supabase lokal dengan seed) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript                                               |
| `npm run format`                     | Prettier                                                          |
| `npm run db -- <cmd>`                | Supabase CLI, mis. `start`, `stop`, `db reset`                    |
| `npm run db:types`                   | Generate tipe TypeScript dari skema lokal                         |
| `node scripts/tambah-toko.mjs`       | Mendaftarkan owner & toko baru (lihat docs/deploy.md)             |
