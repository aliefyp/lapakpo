import { Suspense } from "react";
import { headers } from "next/headers";
import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { ConfirmButton } from "@/components/owner/confirm-button";
import { OwnerPage } from "@/components/owner/owner-page";
import { secondaryButton } from "@/components/owner/ui";
import { signOut } from "../../masuk/actions";
import { StoreForm } from "@/components/owner/store-form";
import { displayWa } from "@/lib/domain/whatsapp";
import { requireOwner } from "@/lib/owner";
import { pushConfigured } from "@/lib/push";
import { changePassword, updateStore } from "./actions";
import { PasswordForm } from "@/components/owner/password-form";
import { PushSettings } from "@/components/owner/push-settings";
import { FormSkeleton } from "@/components/owner/skeleton";
import { rowPoint } from "@/lib/domain/location";

export const metadata: Metadata = {
  title: "Toko · Lapak PO",
  robots: { index: false },
};

export default function StoreSettingsPage() {
  return (
    <OwnerPage
      title="Toko"
      description="Identitas toko di halaman pemesan, nomor WhatsApp, dan akun Anda."
    >
      <Suspense fallback={<FormSkeleton fields={5} />}>
        <StoreSettings />
      </Suspense>
    </OwnerPage>
  );
}

async function StoreSettings() {
  const { store, supabase } = await requireOwner();
  if (!store) return <p>Toko belum terhubung.</p>;
  const pushOn = pushConfigured();
  const [h, devices] = await Promise.all([
    headers(),
    pushOn
      ? supabase
          .from("push_subscriptions")
          .select("id, endpoint, device_label")
          .order("created_at")
      : null,
  ]);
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
          wa: store.wa_number ? displayWa(store.wa_number) : "",
          description: store.description ?? "",
          pickup_address: store.pickup_address ?? "",
          pickup_maps_url: store.pickup_maps_url ?? "",
          pickup_point: rowPoint(store, "pickup"),
          timezone: store.timezone,
          theme_key: store.theme_key,
          logo_path: store.logo_path,
          payment_info: store.payment_info ?? "",
          payment_qris_path: store.payment_qris_path,
          payment_qris_payload: store.payment_qris_payload,
        }}
      />
      {pushOn && (
        <PushSettings
          publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!}
          devices={devices?.data ?? []}
        />
      )}
      <PasswordForm action={changePassword} />
      {/* Di layar lebar tombol Keluar ada di sidebar. */}
      <section aria-labelledby="akun" className="mt-10 lg:hidden">
        <h2 id="akun" className="text-base font-semibold">
          Akun
        </h2>
        <p className="text-ink-soft mt-1 mb-3 text-sm">
          Keluar hanya bila HP ini dipakai orang lain. Anda perlu email dan kata
          sandi untuk masuk lagi.
        </p>
        <ConfirmButton
          action={signOut}
          label="Keluar"
          question="Keluar dari akun ini?"
          confirmLabel="Ya, keluar"
          icon={<LogOut aria-hidden className="size-4" />}
          className={secondaryButton}
        />
      </section>
    </>
  );
}
