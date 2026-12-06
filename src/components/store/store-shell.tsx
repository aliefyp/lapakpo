import { MessageCircle } from "lucide-react";
import { Attribution } from "@/components/attribution";
import { themeKey } from "@/lib/themes";
import { waLink } from "@/lib/domain/whatsapp";
import type { Store } from "@/lib/storefront";

export function StoreShell({
  store,
  children,
  showChat = true,
}: {
  store: Store;
  children: React.ReactNode;
  /** Dimatikan di toko contoh, yang tidak punya nomor sungguhan. */
  showChat?: boolean;
}) {
  return (
    <div
      data-theme={themeKey(store.theme_key)}
      className="bg-ground text-ink flex min-h-dvh flex-col overflow-x-clip"
    >
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col">
        <header className="flex items-center gap-3 px-4 py-3">
          {store.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- logo dari Supabase Storage
            <img
              src={store.logoUrl}
              alt=""
              className="t-mark size-10 object-cover"
            />
          ) : (
            <span
              aria-hidden
              className="t-mark grid size-10 place-items-center text-lg"
            >
              {store.name.slice(0, 1).toUpperCase()}
            </span>
          )}
          <p className="t-title min-w-0 flex-1 truncate text-lg">
            {store.name}
          </p>
          {showChat && (
            <a
              href={waLink(store.wa_number)}
              className="text-ink-soft hover:bg-field inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold print:hidden"
            >
              <MessageCircle aria-hidden className="size-4" />
              Chat
            </a>
          )}
        </header>
        {children}
      </div>
      <Attribution />
    </div>
  );
}
