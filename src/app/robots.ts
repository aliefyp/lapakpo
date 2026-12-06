import type { MetadataRoute } from "next";
import { LAPAKPO_URL } from "@/components/attribution";

/** Beranda dan halaman toko boleh dirayapi; area owner dan alur masuk tidak. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/mulai", "/masuk", "/daftar", "/auth"],
    },
    sitemap: `${LAPAKPO_URL}/sitemap.xml`,
  };
}
