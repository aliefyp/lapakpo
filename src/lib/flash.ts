import "server-only";
import { cookies } from "next/headers";

export const FLASH_COOKIE = "larisin_flash";

export type Flash = { message: string; tone?: "done" | "error" };

/**
 * Pesan sekali tampil untuk aksi yang berakhir dengan redirect (simpan, hapus). Cookie dibaca
 * dan dihapus oleh `FlashToast` di halaman tujuan.
 */
export async function flash(message: string, tone: Flash["tone"] = "done") {
  (await cookies()).set(FLASH_COOKIE, JSON.stringify({ message, tone }), {
    path: "/",
    maxAge: 60,
    sameSite: "lax",
  });
}
