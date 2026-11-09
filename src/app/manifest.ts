import type { MetadataRoute } from "next";

/** PWA untuk owner: dipasang ke layar utama dan langsung membuka dashboard. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lapak PO",
    short_name: "Lapak PO",
    description: "Kelola pre-order UMKM homemade dari HP.",
    lang: "id",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    background_color: "#f3f3ef",
    theme_color: "#1f2030",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
