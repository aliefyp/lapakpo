@AGENTS.md

# Larisin

- Spesifikasi produk: `docs/spec.md`. Rencana bertahap: `docs/plan.md`. Kerjakan satu tahap per branch/PR.
- Konteks produk untuk desain UI ada di `PRODUCT.md`; gunakan skill `impeccable` untuk pekerjaan UI.
- Semua teks UI berbahasa Indonesia. Atribusi bitbaki.com (`src/components/attribution.tsx`) wajib ada
  di halaman pemesan dan dashboard owner.
- Sebelum commit: `npm run lint && npm run typecheck && npm test`; bila menyentuh database juga
  `npm run test:db` (butuh `npm run db -- start`). Setelah mengubah migrasi: `npm run db -- db reset && npm run db:types`.
