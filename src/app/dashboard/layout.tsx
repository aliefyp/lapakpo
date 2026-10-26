import { Plus_Jakarta_Sans } from "next/font/google";
import { OwnerShell } from "@/components/owner/owner-shell";

// Font dashboard dimuat di sini, bukan di root layout: di-preload untuk owner, dan halaman toko
// tidak ikut mengunduhnya.
const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return <OwnerShell fontClass={jakarta.variable}>{children}</OwnerShell>;
}
