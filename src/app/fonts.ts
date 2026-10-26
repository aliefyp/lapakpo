import { Archivo } from "next/font/google";

/**
 * Archivo, huruf halaman pemesan dan halaman umum. Diimpor per layout (bukan di root) supaya
 * hanya di-preload di route yang memakainya; dashboard owner memakai Plus Jakarta Sans.
 */
const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

/** Pembungkus yang membawa variabel Archivo dan memakainya sebagai huruf dasar. */
export const archivoScope = `${archivo.variable} flex flex-1 flex-col font-sans`;
