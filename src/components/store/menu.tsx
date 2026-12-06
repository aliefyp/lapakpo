"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageCircle, Minus, Plus, Search, SearchX } from "lucide-react";
import { StoreEmpty } from "@/components/store/store-empty";
import { AddonSheet } from "@/components/store/addon-sheet";
import { VariantSheet } from "@/components/store/variant-sheet";
import { CategoryMenu, CategoryNav } from "@/components/store/category-nav";
import { PhotoZoom } from "@/components/store/photo-zoom";
import { addLine, itemQty, resolveLines } from "@/lib/cart/lines";
import { setQty, updateCart, useCart, usePrunedCart } from "@/lib/cart/store";
import { lineName, unitPrice } from "@/lib/domain/addons";
import { groupByCategory, type Category } from "@/lib/domain/categories";
import { formatRupiah } from "@/lib/domain/format";
import { maxSelectable } from "@/lib/domain/quota";
import {
  cartBreakdown,
  groupMenuItems,
  groupSummary,
  type MenuEntry,
} from "@/lib/domain/variants";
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
  // Kategori diambil dari menu PO ini; tanpa kategori sama sekali, daftar tampil tanpa judul.
  const categories = [
    ...new Map(
      items.flatMap((i) => (i.category ? [[i.category.id, i.category]] : [])),
    ).values(),
  ] as Category[];
  const grouped = categories.length > 0;
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const visible = needle
    ? items.filter((i) =>
        `${i.name} ${i.description ?? ""}`.toLowerCase().includes(needle),
      )
    : items;
  const groups = grouped
    ? groupByCategory(visible, categories)
    : [{ category: null, items: visible }];
  usePrunedCart(
    poId,
    items.map((i) => i.id),
  );
  // Lembar add-on dirender di luar daftar menu supaya tidak ikut gaya baris menu tema.
  const [choosing, setChoosing] = useState<MenuItem | null>(null);
  // Menu bervarian memakai lembar sendiri (pilih ukuran/rasa/warna).
  const [choosingGroup, setChoosingGroup] = useState<Extract<
    MenuEntry<MenuItem>,
    { kind: "group" }
  > | null>(null);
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
      <div className="relative mx-4 mt-3">
        <Search
          aria-hidden
          className="text-ink-soft pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
        />
        <input
          type="search"
          aria-label="Cari menu"
          placeholder="Cari menu"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoComplete="off"
          className="t-input block h-11 w-full pr-3 pl-9 text-base"
        />
      </div>
      {needle && visible.length === 0 && (
        <div role="status" className="pt-5">
          <StoreEmpty
            icon={SearchX}
            title="Menu tidak ditemukan"
            action={
              <button
                type="button"
                onClick={() => setQuery("")}
                className="t-btn-line inline-flex min-h-11 items-center px-4"
              >
                Hapus pencarian
              </button>
            }
          >
            Tidak ada menu bernama “{query.trim()}”. Coba kata lain.
          </StoreEmpty>
        </div>
      )}
      {grouped && groups.length > 1 && (
        <CategoryNav
          items={groups.map((g) => ({
            id: `kategori-${g.category?.id ?? "lainnya"}`,
            label: g.category?.name ?? "Lainnya",
          }))}
        />
      )}
      {grouped && groups.length > 1 && (
        <CategoryMenu
          raised={count > 0 || !open}
          items={groups.map((g) => ({
            id: `kategori-${g.category?.id ?? "lainnya"}`,
            label: g.category?.name ?? "Lainnya",
            count: g.items.length,
          }))}
        />
      )}
      {groups.map((group) => (
        <section
          key={group.category?.id ?? "lainnya"}
          id={
            grouped ? `kategori-${group.category?.id ?? "lainnya"}` : undefined
          }
          aria-labelledby={
            grouped ? `judul-${group.category?.id ?? "lainnya"}` : undefined
          }
          // Judul kategori tidak tertutup bilah kategori yang menempel.
          className="scroll-mt-16"
        >
          {grouped && (
            <div className="px-4 pt-5">
              <h2
                id={`judul-${group.category?.id ?? "lainnya"}`}
                className="t-heading text-xl"
              >
                {group.category?.name ?? "Lainnya"}
              </h2>
              {group.category?.description && (
                <p className="text-ink-soft mt-1 max-w-[52ch] text-sm">
                  {group.category.description}
                </p>
              )}
            </div>
          )}
          <ul className="t-menu px-4">
            {groupMenuItems(group.items).map((entry) =>
              entry.kind === "item" ? (
                <MenuRow
                  key={entry.item.id}
                  poId={poId}
                  item={entry.item}
                  qty={itemQty(cart, entry.item.id)}
                  open={open}
                  onChoose={() => setChoosing(entry.item)}
                />
              ) : (
                <GroupRow
                  key={`group-${entry.id}`}
                  entry={entry}
                  inCart={cartBreakdown(
                    entry.variants.map((v) => ({
                      name: v.variant?.name ?? "",
                      qty: itemQty(cart, v.id),
                    })),
                  )}
                  open={open}
                  categoryDescription={group.category?.description ?? null}
                  onChoose={() => setChoosingGroup(entry)}
                />
              ),
            )}
          </ul>
        </section>
      ))}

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

      {choosingGroup && (
        <VariantSheet
          key={choosingGroup.id}
          name={choosingGroup.info.groupName}
          label={choosingGroup.info.label}
          variants={choosingGroup.variants}
          inCart={(itemId) => itemQty(cart, itemId)}
          onAdd={(lines) =>
            updateCart(poId, (current) =>
              lines.reduce(
                (next, line) => addLine(next, line.itemId, [], line.qty),
                current,
              ),
            )
          }
          onClose={() => setChoosingGroup(null)}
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

/** Menu bervarian: satu baris untuk semua varian, dengan tombol yang membuka lembar pilihan. */
function GroupRow({
  entry,
  inCart,
  open,
  categoryDescription,
  onChoose,
}: {
  entry: Extract<MenuEntry<MenuItem>, { kind: "group" }>;
  /** Isi keranjang untuk menu ini per varian, mis. "S 1, M 2"; kosong bila tidak ada. */
  inCart: string;
  open: boolean;
  categoryDescription: string | null;
  onChoose: () => void;
}) {
  const { info, variants } = entry;
  const summary = groupSummary(variants);
  const photo =
    info.groupPhotoUrl ?? variants.find((v) => v.photoUrl)?.photoUrl ?? null;
  const description =
    info.groupDescription && info.groupDescription !== categoryDescription
      ? info.groupDescription
      : null;

  return (
    <li className="t-item">
      <div className="t-item-body min-w-0 flex-1">
        <h3 className="t-title text-base leading-snug">{info.groupName}</h3>
        {description && (
          <p className="text-ink-soft mt-1 line-clamp-2 text-sm">
            {description}
          </p>
        )}
        <p className="t-price mt-2 text-lg">
          {summary.uniform ? "" : "mulai "}
          {formatRupiah(summary.from)}
        </p>
        <p
          className={`mt-0.5 text-sm ${summary.soldOut ? "text-danger font-semibold" : "text-ink-soft"}`}
        >
          {summary.soldOut
            ? "Habis"
            : `${info.label}: ${variants.map((v) => v.variant?.name).join(", ")}`}
        </p>
      </div>
      <div className="t-item-media">
        {photo ? (
          <PhotoZoom src={photo} name={info.groupName} />
        ) : (
          // Hanya tampil di tema yang menu-nya berupa galeri foto.
          <span aria-hidden className="t-placeholder">
            {info.groupName.slice(0, 1).toUpperCase()}
          </span>
        )}
        {open && (
          <div className="t-add">
            <button
              type="button"
              disabled={summary.soldOut}
              onClick={onChoose}
              aria-haspopup="dialog"
              aria-label={`Pilih ${info.label.toLowerCase()} ${info.groupName}`}
              className="t-btn-line inline-flex h-9 items-center gap-1 px-3.5 text-sm"
            >
              <Plus aria-hidden className="size-4" />
              Pilih {info.label.toLowerCase()}
            </button>
            {inCart && (
              <p className="mt-1 text-center text-xs font-semibold tabular-nums">
                {inCart} di keranjang
              </p>
            )}
          </div>
        )}
      </div>
    </li>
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

  const action = !open ? null : hasAddons ? (
    <>
      <button
        type="button"
        disabled={soldOut || qty >= max}
        onClick={onChoose}
        aria-haspopup="dialog"
        aria-label={`Tambah ${item.name}`}
        className="t-btn-line inline-flex h-9 items-center gap-1 px-3.5 text-sm"
      >
        <Plus aria-hidden className="size-4" />
        Tambah
      </button>
      {qty > 0 && (
        <p className="mt-1 text-center text-xs font-semibold tabular-nums">
          {qty} di keranjang
        </p>
      )}
    </>
  ) : qty === 0 ? (
    <button
      type="button"
      disabled={soldOut}
      onClick={() => setQty(poId, item.id, 1)}
      aria-label={`Tambah ${item.name}`}
      className="t-btn-line inline-flex h-9 items-center gap-1 px-3.5 text-sm"
    >
      <Plus aria-hidden className="size-4" />
      Tambah
    </button>
  ) : (
    <div className="t-btn-line t-stepper flex h-9 items-center">
      <button
        type="button"
        aria-label={`Kurangi ${item.name}`}
        onClick={() => setQty(poId, item.id, qty - 1)}
        className="grid h-9 w-9 place-items-center"
      >
        <Minus aria-hidden className="size-4" />
      </button>
      <output
        aria-live="polite"
        className="min-w-6 text-center font-bold tabular-nums"
      >
        {qty}
      </output>
      <button
        type="button"
        aria-label={`Tambah ${item.name}`}
        disabled={qty >= max}
        onClick={() => setQty(poId, item.id, qty + 1)}
        className="grid h-9 w-9 place-items-center disabled:opacity-35"
      >
        <Plus aria-hidden className="size-4" />
      </button>
    </div>
  );

  // Pola GoFood: teks di kiri, foto di kanan dengan tombol Tambah menumpang di bawahnya.
  return (
    <li className="t-item">
      <div className="t-item-body min-w-0 flex-1">
        <h3 className="t-title text-base leading-snug">{item.name}</h3>
        {item.description &&
          item.description !== item.category?.description && (
            <p className="text-ink-soft mt-1 line-clamp-2 text-sm">
              {item.description}
            </p>
          )}
        <p className="t-price mt-2 text-lg">{formatRupiah(item.price)}</p>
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
      <div className="t-item-media">
        {item.photoUrl ? (
          <PhotoZoom src={item.photoUrl} name={item.name} />
        ) : (
          // Hanya tampil di tema yang menu-nya berupa galeri foto.
          <span aria-hidden className="t-placeholder">
            {item.name.slice(0, 1).toUpperCase()}
          </span>
        )}
        {action && <div className="t-add">{action}</div>}
      </div>
    </li>
  );
}
