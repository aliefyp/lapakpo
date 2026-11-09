/**
 * Tema halaman toko. Setiap tema membawa gaya bentuknya sendiri (lihat kelas `t-*` di
 * globals.css), bukan hanya warna. Kunci tetap sama dengan versi pertama supaya toko lama aman.
 */
export const THEMES = [
  {
    key: "larisin",
    label: "Lapak PO",
    description: "Navy dan lime, kartu putih. Sama seperti dashboard.",
  },
  {
    key: "krem-klasik",
    label: "Klasik",
    description: "Huruf rapat tebal, krem dan bata.",
  },
  {
    key: "ceria",
    label: "Neo Brutalism",
    description: "Garis hitam tebal, bayangan keras, warna terang.",
  },
  {
    key: "minimal",
    label: "Flat",
    description: "Hitam-putih, tanpa garis dan bayangan.",
  },
  {
    key: "pastel",
    label: "Lembut",
    description: "Kartu bulat melayang, warna pastel.",
  },
  {
    key: "bubble",
    label: "Bubble",
    description: "Merah bata dan krem, huruf bulat tebal, kartu bergaris.",
  },
  {
    key: "coklat-bakery",
    label: "Kartu Menu",
    description: "Serif klasik seperti menu cetak toko roti.",
  },
  {
    key: "hijau-daun",
    label: "Galeri",
    description: "Menu berupa grid foto besar.",
  },
] as const;

export type ThemeKey = (typeof THEMES)[number]["key"];

/** Tema toko baru dan cadangan bila kunci tema tidak dikenal. Sama dengan default kolom di database. */
export const DEFAULT_THEME: ThemeKey = "larisin";

export function themeKey(value: string | null | undefined): ThemeKey {
  return THEMES.some((t) => t.key === value)
    ? (value as ThemeKey)
    : DEFAULT_THEME;
}
