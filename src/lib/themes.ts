export const THEMES = [
  { key: "krem-klasik", label: "Krem Klasik" },
  { key: "pastel", label: "Pastel" },
  { key: "hijau-daun", label: "Hijau Daun" },
  { key: "coklat-bakery", label: "Coklat Bakery" },
  { key: "minimal", label: "Minimal Hitam-Putih" },
  { key: "ceria", label: "Ceria" },
] as const;

export type ThemeKey = (typeof THEMES)[number]["key"];

export function themeKey(value: string | null | undefined): ThemeKey {
  return THEMES.some((t) => t.key === value)
    ? (value as ThemeKey)
    : "krem-klasik";
}
