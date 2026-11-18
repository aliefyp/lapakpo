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
    { url: `${LAPAKPO_URL}/privasi`, changeFrequency: "yearly", priority: 0.2 },
    {
      url: `${LAPAKPO_URL}/ketentuan`,
      changeFrequency: "yearly",
      priority: 0.2,
    },
  ];
}
