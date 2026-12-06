/**
 * Asal kunjungan pertama calon owner. Disimpan di cookie sebelum pergi ke Google, karena query
 * iklan hilang saat redirect login, lalu dibaca sekali di `/auth/callback`.
 */
export const FIRST_TOUCH_COOKIE = "lp_asal";
export const FIRST_TOUCH_MAX_AGE = 60 * 60 * 24 * 30;

const QUERY_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "fbclid",
  "gclid",
  "ttclid",
  "msclkid",
] as const;
const KEYS = [...QUERY_KEYS, "referrer"] as const;
const MAX_VALUE = 200;

export type FirstTouch = Partial<Record<(typeof KEYS)[number], string>>;

function clean(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, MAX_VALUE);
  return trimmed || null;
}

/** Null bila kunjungan ini tidak punya asal yang berarti (langsung, atau dari situs sendiri). */
export function readFirstTouch(
  search: string,
  referrer: string,
  ownHost: string,
): FirstTouch | null {
  const params = new URLSearchParams(search);
  const touch: FirstTouch = {};
  for (const key of QUERY_KEYS) {
    const value = clean(params.get(key));
    if (value) touch[key] = value;
  }
  try {
    const host = new URL(referrer).hostname;
    if (host && host !== ownHost) touch.referrer = host;
  } catch {
    // Tanpa referrer yang sah: cukup pakai query.
  }
  return Object.keys(touch).length > 0 ? touch : null;
}

/** Isi cookie bisa diubah pengunjung: hanya kunci yang dikenal dan nilai pendek yang lolos. */
export function parseFirstTouch(raw: string | undefined): FirstTouch {
  if (!raw) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (typeof parsed !== "object" || parsed === null) return {};
  const touch: FirstTouch = {};
  for (const key of KEYS) {
    const value = clean((parsed as Record<string, unknown>)[key]);
    if (value) touch[key] = value;
  }
  return touch;
}
