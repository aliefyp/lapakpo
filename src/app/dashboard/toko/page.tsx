import { Suspense } from "react";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { OwnerPage } from "@/components/owner/owner-page";
import { StoreForm } from "@/components/owner/store-form";
import { displayWa } from "@/lib/domain/whatsapp";
import { requireOwner } from "@/lib/owner";
import { signOut } from "../../masuk/actions";
import { changePassword, updateStore } from "./actions";
import { PasswordForm } from "@/components/owner/password-form";

export const metadata: Metadata = {
  title: "Toko · Larisin",
  robots: { index: false },
};

export default function StoreSettingsPage() {
  return (
    <OwnerPage
      title="Toko"
      action={
        <form action={signOut}>
          <button
            type="submit"
            className="text-ink-soft hover:bg-field inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold"
          >
            <LogOut aria-hidden className="size-4" />
            Keluar
          </button>
        </form>
      }
    >
      <Suspense fallback={<p className="text-ink-soft">Memuat pengaturan…</p>}>
        <StoreSettings />
      </Suspense>
    </OwnerPage>
  );
}

async function StoreSettings() {
  const { store } = await requireOwner();
  if (!store) return <p>Toko belum terhubung.</p>;
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  return (
    <>
      <StoreForm
        action={updateStore}
        storeId={store.id}
        origin={origin}
        publicBase={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public`}
        initial={{
          name: store.name,
          slug: store.slug,
          wa: displayWa(store.wa_number),
          description: store.description ?? "",
          pickup_address: store.pickup_address ?? "",
          pickup_maps_url: store.pickup_maps_url ?? "",
          timezone: store.timezone,
          theme_key: store.theme_key,
          logo_path: store.logo_path,
        }}
      />
      <PasswordForm action={changePassword} />
    </>
  );
}
