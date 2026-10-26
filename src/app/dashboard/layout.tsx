import { jakartaVariable } from "@/app/fonts-jakarta";
import { OwnerShell } from "@/components/owner/owner-shell";

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return <OwnerShell fontClass={jakartaVariable}>{children}</OwnerShell>;
}
