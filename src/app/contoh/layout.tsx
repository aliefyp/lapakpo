import type { Metadata } from "next";
import { archivoScope } from "@/app/fonts";
import { jakartaVariable } from "@/app/fonts-jakarta";

export const metadata: Metadata = { robots: { index: false } };

/** Huruf yang sama dengan halaman toko sungguhan. */
export default function DemoLayout({ children }: LayoutProps<"/contoh">) {
  return <div className={`${archivoScope} ${jakartaVariable}`}>{children}</div>;
}
