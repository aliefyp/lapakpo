// Slug yang bentrok dengan rute aplikasi.
export const RESERVED_SLUGS = new Set([
  "dashboard",
  "masuk",
  "mulai",
  "auth",
  "api",
  "admin",
  "larisin",
  "bitbaki",
  "toko",
  "pesanan",
  "daftar",
  "contoh",
  "privasi",
  "ketentuan",
  "kredit",
]);

export const SLUG_HINT =
  "3–40 huruf kecil, angka, atau tanda hubung. Contoh: dapur-bunda.";

/** Pesan galat untuk slug, atau null bila bisa dipakai. Ketersediaan di database dicek terpisah. */
export function slugError(slug: string): string | null {
  if (
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ||
    slug.length < 3 ||
    slug.length > 40
  )
    return SLUG_HINT;
  if (RESERVED_SLUGS.has(slug))
    return "Link ini sudah dipakai sistem. Pilih yang lain.";
  return null;
}

/** "Dapur Bunda Siti!" → "dapur-bunda-siti". Dipakai menyarankan link dari nama toko. */
export function slugify(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
}

/** Nama toko draf dari akun Google: "Toko Siti" dari "Siti Aminah"; "Toko saya" bila tak ada nama. */
export function draftStoreName(fullName: unknown): string {
  const first =
    typeof fullName === "string" ? fullName.trim().split(/\s+/)[0] : "";
  return first ? `Toko ${first}`.slice(0, 80) : "Toko saya";
}
