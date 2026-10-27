import { redirect } from "next/navigation";

/** Daftar Pre Order kini halaman utama dashboard; alamat lama tetap berfungsi. */
export default function PoListRedirect() {
  redirect("/dashboard");
}
