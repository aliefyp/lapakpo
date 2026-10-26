"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle, Minus, Plus } from "lucide-react";
import { AddonSheet } from "@/components/store/addon-sheet";
import { addLine, itemQty, resolveLines } from "@/lib/cart/lines";
import { setQty, updateCart, useCart, usePrunedCart } from "@/lib/cart/store";
import { lineName, unitPrice } from "@/lib/domain/addons";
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
  usePrunedCart(
    poId,
    items.map((i) => i.id),
  );
  // Lembar add-on dirender di luar daftar menu supaya tidak ikut gaya baris menu tema.
  const [choosing, setChoosing] = useState<MenuItem | null>(null);
  const lines = resolveLines(cart, items);
  const count = lines.reduce((sum, l) => sum + l.qty, 0);
  const total = lines.reduce(
    (sum, l) =>
      sum + l.qty * unitPrice({ price: l.item.price, addons: l.addons }),
    0,
  );
  const overLimit = items.some(
    (item) =>
      item.remaining !== null && itemQty(cart, item.id) > item.remaining,
  );

  const askOwner = waLink(
    store.wa_number,
    askOwnerMessage({
      storeName: store.name,
      poTitle,
      reason: open ? "quota_exceeded" : "po_closed",
      deliveryDate,
      items: lines.map((l) => ({
        name: lineName(l.item.name, l.addons),
        qty: l.qty,
      })),
    }),
  );

  return (
    <>
      <ul className="t-menu px-4">
        {items.map((item) => (
          <MenuRow
            key={item.id}
            poId={poId}
            item={item}
            qty={itemQty(cart, item.id)}
            open={open}
            onChoose={() => setChoosing(item)}
          />
        ))}
      </ul>

      {choosing && (
        <AddonSheet
          key={choosing.id}
          name={choosing.name}
          price={choosing.price}
          addons={choosing.addons}
          max={Math.max(
            maxSelectable(choosing.remaining) - itemQty(cart, choosing.id),
            0,
          )}
          onAdd={(addonIds, add) =>
            updateCart(poId, (current) =>
              addLine(current, choosing.id, addonIds, add),
            )
          }
          onClose={() => setChoosing(null)}
        />
      )}

      {(count > 0 || !open) && (
        <div className="t-bar sticky bottom-0 z-20 mt-auto px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] motion-safe:animate-[cart-in_240ms_cubic-bezier(0.16,1,0.3,1)]">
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
                <span className="t-price block text-2xl">
                  {formatRupiah(total)}
                </span>
              </p>
              {overLimit ? (
                <span className="t-btn-off inline-flex h-12 items-center px-6">
                  Lanjut
                </span>
              ) : (
                <Link
                  href={checkoutHref}
                  className="t-btn inline-flex h-12 items-center px-6 text-lg"
                >
                  Lanjut
                </Link>
              )}
            </div>
          ) : (
            <a
              href={askOwner}
              className="t-btn flex h-12 items-center justify-center gap-2"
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
  onChoose,
}: {
  poId: string;
  item: MenuItem;
  qty: number;
  open: boolean;
  onChoose: () => void;
}) {
  const max = maxSelectable(item.remaining);
  const soldOut = item.remaining === 0;
  const over = item.remaining !== null && qty > item.remaining;
  const hasAddons = item.addons.length > 0;

  return (
    <li className="t-item">
      {item.photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- foto menu dari Supabase Storage
        <img src={item.photoUrl} alt="" className="t-photo" />
      ) : (
        // Hanya tampil di tema yang menu-nya berupa galeri foto.
        <span aria-hidden className="t-placeholder">
          {item.name.slice(0, 1).toUpperCase()}
        </span>
      )}
      <div className="t-item-body min-w-0 flex-1">
        <h3 className="t-title text-lg">{item.name}</h3>
        {item.description && (
          <p className="text-ink-soft mt-0.5 text-sm">{item.description}</p>
        )}
        {hasAddons && (
          <p className="text-ink-soft mt-0.5 text-sm">
            Bisa tambah{" "}
            {item.addons.map((a) => a.name.toLowerCase()).join(", ")}
          </p>
        )}
        {open && item.remaining !== null && (
          <p
            className={`mt-0.5 text-sm ${soldOut || over ? "text-danger font-semibold" : "text-ink-soft"}`}
          >
            {soldOut
              ? "Habis"
              : over
                ? `Sisa ${item.remaining}, kurangi pesanan`
                : `Sisa ${item.remaining}`}
          </p>
        )}
      </div>
      <div className="t-item-side">
        <p className="t-price text-2xl">{formatRupiah(item.price)}</p>
        {open && hasAddons && (
          <div className="flex flex-col items-end gap-1">
            <button
              type="button"
              disabled={soldOut || qty >= max}
              onClick={onChoose}
              aria-haspopup="dialog"
              className="t-btn-line h-11 px-4"
            >
              Tambah
            </button>
            {qty > 0 && (
              <p className="text-sm font-semibold tabular-nums">
                {qty} di keranjang
              </p>
            )}
          </div>
        )}
        {open && !hasAddons && (
          <div>
            {qty === 0 ? (
              <button
                type="button"
                disabled={soldOut}
                onClick={() => setQty(poId, item.id, 1)}
                className="t-btn-line h-11 px-4"
              >
                Tambah
              </button>
            ) : (
              <div className="t-btn-line t-stepper flex items-center">
                <button
                  type="button"
                  aria-label={`Kurangi ${item.name}`}
                  onClick={() => setQty(poId, item.id, qty - 1)}
                  className="grid size-11 place-items-center"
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
                  className="grid size-11 place-items-center disabled:opacity-35"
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
