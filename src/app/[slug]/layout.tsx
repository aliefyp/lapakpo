import { archivoScope } from "@/app/fonts";

export default function StoreLayout({ children }: LayoutProps<"/[slug]">) {
  return <div className={archivoScope}>{children}</div>;
}
