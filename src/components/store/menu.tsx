"use client";

import Link from "next/link";
import { MessageCircle, Minus, Plus } from "lucide-react";
import { setQty, useCart } from "@/lib/cart/store";
import { formatRupiah } from "@/lib/domain/format";
import { maxSelectable } from "@/lib/domain/quota";
import { askOwnerMessage, waLink } from "@/lib/domain/whatsapp";
import type { MenuItem } from "@/lib/storefront";

type Props = {
  poId: string;
  items: MenuItem[];
  open: boolean;
  checkoutHref: string;
  store: { name: string; wa_number: string };
  poTitle: string;
  deliveryDate: string | null;
};

export function Menu({
  poId,
  items,
  open,
  checkoutHref,
  store,
  poTitle,
  deliveryDate,
}: Props) {
  const cart = useCart(poId);
  const lines = items
    .filter((item) => (cart[item.id] ?? 0) > 0)
    .map((item) => ({ item, qty: cart[item.id] }));
  const count = lines.reduce((sum, l) => sum + l.qty, 0);
  const total = lines.reduce((sum, l) => sum + l.qty * l.item.price, 0);
  const overLimit = lines.some(
    (l) => l.item.remaining !== null && l.qty > l.item.remaining,
  );

  const askOwner = waLink(
    store.wa_number,
    askOwnerMessage({
      storeName: store.name,
      poTitle,
      reason: open ? "quota_exceeded" : "po_closed",
      deliveryDate,
      items: lines.map((l) => ({ name: l.item.name, qty: l.qty })),
    }),
  );

  return (
    <>
      <ul className="px-4">
        {items.map((item) => (
          <MenuRow
            key={item.id}
            poId={poId}
            item={item}
            qty={cart[item.id] ?? 0}
            open={open}
          />
        ))}
      </ul>

      {(count > 0 || !open) && (
        <div className="border-line bg-field sticky bottom-0 z-20 mt-auto border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-6px_16px_-10px_rgb(0_0_0/0.25)] motion-safe:animate-[cart-in_240ms_cubic-bezier(0.16,1,0.3,1)]">
          {open && overLimit && (
            <p className="text-danger mb-2 text-sm font-medium">
              Ada menu yang melebihi sisa kuota. Kurangi jumlahnya atau{" "}
              <a href={askOwner} className="underline">
                tanya owner
              </a>
              .
            </p>
          )}
          {open ? (
            <div className="flex items-center gap-3">
              <p className="min-w-0 flex-1 leading-tight">
                <span className="text-ink-soft block text-sm">
                  {count} item
                </span>
                <span className="block text-2xl font-extrabold [font-stretch:75%] tabular-nums">
                  {formatRupiah(total)}
                </span>
              </p>
              {overLimit ? (
                <span className="border-line bg-ground text-ink-soft inline-flex h-12 items-center rounded-md border-2 px-6 font-semibold">
                  Lanjut
                </span>
              ) : (
                <Link
                  href={checkoutHref}
                  className="bg-accent text-accent-ink inline-flex h-12 items-center rounded-md px-6 text-lg font-bold"
                >
                  Lanjut
                </Link>
              )}
            </div>
          ) : (
            <a
              href={askOwner}
              className="bg-accent text-accent-ink flex h-12 items-center justify-center gap-2 rounded-md font-bold"
            >
              <MessageCircle aria-hidden className="size-5" />
              Tanya owner via WhatsApp
            </a>
          )}
        </div>
      )}
    </>
  );
}

function MenuRow({
  poId,
  item,
  qty,
  open,
}: {
  poId: string;
  item: MenuItem;
  qty: number;
  open: boolean;
}) {
  const max = maxSelectable(item.remaining);
  const soldOut = item.remaining === 0;
  const over = item.remaining !== null && qty > item.remaining;

  return (
    <li className="border-line flex gap-3 border-b py-4 last:border-b-0">
      {item.photoUrl && (
        // eslint-disable-next-line @next/next/no-img-element -- foto menu dari Supabase Storage
        <img
          src={item.photoUrl}
          alt=""
          className="size-20 shrink-0 rounded-md object-cover"
        />
      )}
      <div className="min-w-0 flex-1">
        <h3 className="text-lg leading-tight font-bold [font-stretch:87.5%]">
          {item.name}
        </h3>
        {item.description && (
          <p className="text-ink-soft mt-0.5 text-sm">{item.description}</p>
        )}
        {open && item.remaining !== null && (
          <p
            className={`mt-0.5 text-sm ${soldOut || over ? "text-danger font-semibold" : "text-ink-soft"}`}
          >
            {soldOut
              ? "Habis untuk tanggal ini"
              : over
                ? `Sisa ${item.remaining}, kurangi pesanan`
                : `Sisa ${item.remaining}`}
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-col items-end gap-2">
        <p className="text-2xl leading-none font-extrabold [font-stretch:75%] tabular-nums">
          {formatRupiah(item.price)}
        </p>
        {open && (
          <div>
            {qty === 0 ? (
              <button
                type="button"
                disabled={soldOut}
                onClick={() => setQty(poId, item.id, 1)}
                className="border-accent text-accent disabled:border-line disabled:text-ink-soft h-11 rounded-md border-2 px-4 font-bold"
              >
                Tambah
              </button>
            ) : (
              <div className="border-accent flex items-center rounded-md border-2">
                <button
                  type="button"
                  aria-label={`Kurangi ${item.name}`}
                  onClick={() => setQty(poId, item.id, qty - 1)}
                  className="text-accent grid size-11 place-items-center"
                >
                  <Minus aria-hidden className="size-5" />
                </button>
                <output
                  aria-live="polite"
                  className="min-w-7 text-center text-lg font-bold tabular-nums"
                >
                  {qty}
                </output>
                <button
                  type="button"
                  aria-label={`Tambah ${item.name}`}
                  disabled={qty >= max}
                  onClick={() => setQty(poId, item.id, qty + 1)}
                  className="text-accent disabled:text-line grid size-11 place-items-center"
                >
                  <Plus aria-hidden className="size-5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
