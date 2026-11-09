import { waSearchKey } from "./whatsapp";

/** Batas baris di daftar pelanggan; pencarian menyempitkannya. */
export const CUSTOMER_LIST_LIMIT = 100;

/** Menetralkan `%`, `_` dan `\` supaya teks pencarian dicocokkan apa adanya oleh `ilike`. */
export function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, "\\$&");
}

/** Pencarian pelanggan: awalan nomor bila isiannya angka, selain itu potongan nama. */
export type CustomerSearch =
  { kind: "wa"; prefix: string } | { kind: "name"; pattern: string };

export function customerSearch(raw: string): CustomerSearch | null {
  const q = raw.trim().slice(0, 60);
  if (!q) return null;
  const prefix = waSearchKey(q);
  return prefix
    ? { kind: "wa", prefix }
    : { kind: "name", pattern: `%${escapeLike(q)}%` };
}

/** Saran saat mengetik baru muncul setelah isiannya cukup spesifik, supaya tidak menampilkan semua orang. */
export const SUGGEST_MIN_NAME = 2;
export const SUGGEST_MIN_DIGITS = 3;
export const SUGGEST_LIMIT = 5;

export function suggestionSearch(raw: string): CustomerSearch | null {
  const search = customerSearch(raw);
  if (!search) return null;
  if (search.kind === "name")
    return raw.trim().length >= SUGGEST_MIN_NAME ? search : null;
  return raw.replace(/\D/g, "").length >= SUGGEST_MIN_DIGITS ? search : null;
}
