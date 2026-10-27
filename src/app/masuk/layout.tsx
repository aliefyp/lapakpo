import { jakartaVariable } from "@/app/fonts-jakarta";

/** Halaman masuk memakai tampilan dashboard owner: token `data-app="owner"` dan Plus Jakarta Sans. */
export default function LoginLayout({ children }: LayoutProps<"/masuk">) {
  return (
    <div
      data-app="owner"
      className={`${jakartaVariable} bg-frame text-ink flex flex-1 flex-col`}
    >
      {children}
    </div>
  );
}
