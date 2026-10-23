import { Suspense } from "react";
import { OwnerNav } from "@/components/owner/owner-nav";

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return (
    <div className="pb-[calc(4rem+env(safe-area-inset-bottom))]">
      {children}
      <Suspense fallback={null}>
        <OwnerNav />
      </Suspense>
    </div>
  );
}
