import type { Metadata, Viewport } from "next";
import { Fraunces, Nunito, Space_Grotesk } from "next/font/google";
import "./globals.css";

// Font tema toko: tidak di-preload, jadi hanya diunduh di toko yang memakainya.
const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  preload: false,
});
const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
  preload: false,
});
const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Lapak PO",
  description: "Pre-order untuk UMKM homemade, langsung dari link di bio.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Keyboard Android mengecilkan halaman, bukan menutupinya: panel bawah di dashboard tetap
  // terlihat saat kolom isiannya difokuskan.
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${fraunces.variable} ${nunito.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
