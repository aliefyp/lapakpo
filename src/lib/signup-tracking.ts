import "server-only";
import { track } from "@vercel/analytics/server";
import { createAdminClient } from "@/lib/supabase/public";
import type { FirstTouch } from "@/lib/domain/first-touch";

/** Asal tombol daftar yang dicatat; nilai lain dari URL diabaikan. */
const CTA_PLACES = new Set([
  "header",
  "hero",
  "harga",
  "penutup",
  "footer",
  "contoh",
]);

export function ctaPlace(value: string | null): string {
  return value && CTA_PLACES.has(value) ? value : "lain";
}

/** Pengukuran tidak boleh menggagalkan pendaftaran: semua galat berhenti di sini. */
export async function trackSafely(
  name: string,
  properties: Record<string, string | boolean>,
  headers: Headers,
) {
  try {
    await track(name, properties, { headers });
  } catch (error) {
    console.error(`[pengukuran] ${name} gagal:`, error);
  }
}

/**
 * Menyimpan asal pendaftaran sekali per toko, di tabel tertutup karena `stores` bisa dibaca publik.
 * Baris yang benar-benar baru menandai pendaftaran baru.
 */
export async function recordSignup(
  storeId: string,
  source: FirstTouch,
  headers: Headers,
) {
  try {
    const { data, error } = await createAdminClient()
      .from("store_signups")
      .upsert(
        { store_id: storeId, source },
        { onConflict: "store_id", ignoreDuplicates: true },
      )
      .select("store_id");
    if (error) throw error;
    if (data.length > 0)
      await trackSafely(
        "signup_complete",
        {
          utm_source: source.utm_source ?? "",
          referrer: source.referrer ?? "",
        },
        headers,
      );
  } catch (error) {
    console.error("[pengukuran] asal pendaftaran gagal disimpan:", error);
  }
}
