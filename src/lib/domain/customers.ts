/** Batas baris di daftar pelanggan; pencarian menyempitkannya. */
export const CUSTOMER_LIST_LIMIT = 100;

/** Menetralkan `%`, `_` dan `\` supaya teks pencarian dicocokkan apa adanya oleh `ilike`. */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, "\\$&");
}
