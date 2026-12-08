/**
 * Paket toko (docs/monetisasi.md). Gratis: satu PO dibuka, Laporan ringkasan 1 bulan dan daftar
 * belum lunas. Pro: beberapa PO sekaligus, rentang 3/6/12 bulan dengan pembanding, laba dan margin,
 * tab Menu dan Pelanggan, ekspor Excel. Paket hanya diubah pemilik Larisin (trigger di database).
 */
export type StorePlan = "gratis" | "pro";

export function isPro(store: { plan: StorePlan }): boolean {
  return store.plan === "pro";
}
