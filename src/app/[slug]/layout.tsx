import { archivoScope } from "@/app/fonts";
import { jakartaVariable } from "@/app/fonts-jakarta";

/** Archivo untuk tema-tema lama, Plus Jakarta Sans untuk tema default "Lapak PO". */
export default function StoreLayout({ children }: LayoutProps<"/[slug]">) {
  return <div className={`${archivoScope} ${jakartaVariable}`}>{children}</div>;
}
