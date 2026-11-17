import type { MetadataRoute } from "next";
import { LAPAKPO_URL } from "@/components/attribution";

/** Hanya halaman pemasaran; halaman toko dibagikan lewat link pemiliknya, bukan lewat mesin pencari. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: LAPAKPO_URL,
      changeFrequency: "monthly",
      priority: 1,
    },
  ];
}
