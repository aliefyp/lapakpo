import type { Metadata } from "next";
import { OwnerPage } from "@/components/owner/owner-page";
import { MenuImportForm } from "@/components/owner/menu-import-form";

export const metadata: Metadata = {
  title: "Impor menu · Lapak PO",
  robots: { index: false },
};

export default function MenuImportPage() {
  return (
    <OwnerPage title="Impor menu dari Excel" back="/dashboard/menu" wide>
      <MenuImportForm />
    </OwnerPage>
  );
}
