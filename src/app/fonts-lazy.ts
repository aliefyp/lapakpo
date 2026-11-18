import { Archivo } from "next/font/google";

// Archivo tanpa preload untuk root not-found: halaman itu ikut termuat di setiap route (juga
// dashboard), dan berada di file sendiri supaya deklarasi yang di-preload tidak ikut terimpor.
const archivoLazy = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
  preload: false,
});

export const archivoLazyVariable = archivoLazy.variable;

export const archivoLazyScope = `${archivoLazy.variable} flex flex-1 flex-col font-sans`;
