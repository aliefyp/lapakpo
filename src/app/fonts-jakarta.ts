import { Plus_Jakarta_Sans } from "next/font/google";

/**
 * Plus Jakarta Sans: huruf dashboard owner, halaman masuk, dan tema toko "Lapak PO". Diimpor per
 * layout (bukan di root) supaya hanya di-preload di route yang memakainya.
 */
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export const jakartaVariable = jakarta.variable;
