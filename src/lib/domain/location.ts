/** Titik lokasi di peta (derajat desimal). */
export type Point = { lat: number; lng: number };

/** Titik dari dua nilai teks/angka; null bila kosong, tidak lengkap, atau di luar rentang. */
export function parsePoint(lat: unknown, lng: unknown): Point | null {
  const a = toNumber(lat);
  const b = toNumber(lng);
  if (a === null || b === null) return null;
  if (a < -90 || a > 90 || b < -180 || b > 180) return null;
  return { lat: round(a), lng: round(b) };
}

/** Titik dari form: `<prefix>_lat` dan `<prefix>_lng`. */
export function pointFromForm(form: FormData, prefix: string): Point | null {
  return parsePoint(form.get(`${prefix}_lat`), form.get(`${prefix}_lng`));
}

/** Kolom database dari titik (keduanya null bila tidak ada titik). */
export function pointColumns<P extends string>(
  prefix: P,
  point: Point | null,
): Record<`${P}_lat` | `${P}_lng`, number | null> {
  return {
    [`${prefix}_lat`]: point?.lat ?? null,
    [`${prefix}_lng`]: point?.lng ?? null,
  } as Record<`${P}_lat` | `${P}_lng`, number | null>;
}

/** Titik dari baris database, mis. `rowPoint(order, "address")`. */
export function rowPoint(
  row: Record<string, unknown> | null | undefined,
  prefix: string,
): Point | null {
  if (!row) return null;
  return parsePoint(row[`${prefix}_lat`], row[`${prefix}_lng`]);
}

/** Link Google Maps yang membuka tepat di titik. */
export function pointMapsUrl(point: Point): string {
  return `https://www.google.com/maps/search/?api=1&query=${point.lat},${point.lng}`;
}

/** Link Google Maps: titik bila ada, kalau tidak cari berdasarkan teks alamat. */
export function addressMapsUrl(
  address: string | null | undefined,
  point: Point | null,
): string | null {
  if (point) return pointMapsUrl(point);
  const text = address?.trim();
  if (!text) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text)}`;
}

/** Pusat peta bila belum ada titik: Jakarta. */
export const DEFAULT_CENTER: Point = { lat: -6.2, lng: 106.816666 };

function toNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string" || v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

// Enam desimal ≈ 11 cm: cukup untuk pintu rumah, tanpa angka panjang di link.
function round(n: number): number {
  return Math.round(n * 1e6) / 1e6;
}

type PickupSource = {
  pickup_address: string | null;
  pickup_maps_url: string | null;
  pickup_lat: number | null;
  pickup_lng: number | null;
};

/**
 * Lokasi ambil yang berlaku: alamat khusus PO bila diisi, kalau tidak alamat toko. Link peta dari
 * titik bila ada, kalau tidak link Google Maps lama yang ditempel owner.
 */
export function pickupLocation(
  po: PickupSource,
  store: PickupSource,
): { address: string | null; point: Point | null; mapsUrl: string | null } {
  const src = po.pickup_address ? po : store;
  const point = rowPoint(src, "pickup");
  return {
    address: src.pickup_address,
    point,
    mapsUrl: point ? pointMapsUrl(point) : src.pickup_maps_url || null,
  };
}
