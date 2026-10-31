import "server-only";
import { headers } from "next/headers";

/** Alamat situs seperti yang dilihat peramban (`https://host`), juga di balik proxy Vercel. */
export async function requestOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  return `${h.get("x-forwarded-proto") ?? "http"}://${host}`;
}
