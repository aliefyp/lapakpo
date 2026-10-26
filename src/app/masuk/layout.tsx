import { archivoScope } from "@/app/fonts";

export default function LoginLayout({ children }: LayoutProps<"/masuk">) {
  return <div className={archivoScope}>{children}</div>;
}
