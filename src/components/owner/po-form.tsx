"use client";

import { formatRupiah } from "@/lib/domain/format";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import type { PoState } from "@/app/dashboard/po/actions";
import { Field, MoneyInput, inputClass, sectionTitle } from "./fields";
import {
  EmptyState,
  ownerPicker,
  ProBadge,
  Saving,
  secondaryButton,
  textAction,
} from "./ui";
import { Plus, UtensilsCrossed, X } from "lucide-react";
import { useResultToast } from "./use-result-toast";
import { addDays } from "@/lib/domain/schedule";
import { LocationPicker } from "@/components/location-picker";
import type { Point } from "@/lib/domain/location";

export type PoFormProduct = {
  id: string;
  name: string;
  base_price: number;
  /** HPP menu; jadi acuan bila HPP PO dikosongkan. */
  hpp: number | null;
  is_active: boolean;
  /** Nama add-on aktif yang ikut otomatis bersama menu ini. */
  addons: string[];
  /** Varian: anak menunjuk induknya; induk membawa nama pilihannya ("Ukuran"). */
  parent_id: string | null;
  variant_label: string | null;
  variant_name: string | null;
  sort: number;
};
export type PoFormItem = {
  product_id: string;
  price: number;
  quota: number | null;
  /** HPP khusus PO ini; null = ikut HPP menu. */
  hpp: number | null;
};

export type PoFormInitial = {
  title: string;
  description: string;
  status: "draft" | "open" | "closed";
  /** Tanggal antar/ambil, urut. Lebih dari satu: pemesan memilih salah satunya. */
  delivery_dates: string[];
  closes_at: string; // datetime-local di zona toko
  allow_pickup: boolean;
  allow_delivery: boolean;
  /** Ongkir pesanan diantar: flat (nominal tetap, 0 = gratis) atau dinamis (diisi owner). */
  shipping_mode: "flat" | "dinamis";
  shipping_flat_fee: number;
  pickup_address: string;
  pickup_maps_url: string;
  pickup_point: Point | null;
  pickup_time_note: string;
  items: PoFormItem[];
};

type Props = {
  action: (prev: PoState, form: FormData) => Promise<PoState>;
  initial: PoFormInitial;
  products: PoFormProduct[];
  timezoneLabel: string;
  storePickupAddress: string | null;
  storePickupPoint?: Point | null;
  submitLabel: string;
  /** PO lain yang sedang menerima pesanan; selama ada, PO ini tidak bisa dibuka. */
  openPo: { id: string; title: string } | null;
  /** Toko ber-izin banyak PO (fitur PRO). Selain itu, opsi "Buka" diberi label PRO. */
  multiPo: boolean;
};

const STATUS_OPTIONS = [
  ["draft", "Draft", "Belum terlihat oleh pemesan."],
  ["open", "Buka", "Pemesan bisa memesan sampai batas tutup."],
  [
    "closed",
    "Tutup",
    "Terlihat sebagai PO tutup; pemesan diarahkan ke PO yang sedang dibuka atau ke WhatsApp.",
  ],
] as const;

export function PoForm({
  action,
  initial,
  products,
  timezoneLabel,
  storePickupAddress,
  storePickupPoint,
  submitLabel,
  openPo,
  multiPo,
}: Props) {
  const [state, formAction, pending] = useActionState(action, {} as PoState);
  useResultToast(state);
  const [status, setStatus] = useState(initial.status);
  const [items, setItems] = useState<
    Record<string, { price: string; quota: string; hpp: string }>
  >(() =>
    Object.fromEntries(
      initial.items.map((i) => [
        i.product_id,
        {
          price: String(i.price),
          quota: i.quota ? String(i.quota) : "",
          hpp: i.hpp === null ? "" : String(i.hpp),
        },
      ]),
    ),
  );
  const [order, setOrder] = useState<string[]>(() =>
    initial.items.map((i) => i.product_id),
  );
  const [customPickup, setCustomPickup] = useState(
    Boolean(initial.pickup_address),
  );
  const [dates, setDates] = useState(initial.delivery_dates);
  const [delivery, setDelivery] = useState(initial.allow_delivery);
  const [shippingMode, setShippingMode] = useState(initial.shipping_mode);
  const [flatFee, setFlatFee] = useState(
    initial.shipping_flat_fee ? String(initial.shipping_flat_fee) : "",
  );
  const err = state.fields ?? {};

  const toggle = (product: PoFormProduct) => {
    if (items[product.id]) {
      const next = { ...items };
      delete next[product.id];
      setItems(next);
      setOrder(order.filter((id) => id !== product.id));
    } else {
      setItems({
        ...items,
        [product.id]: {
          price: String(product.base_price),
          quota: "",
          hpp: "",
        },
      });
      setOrder([...order, product.id]);
    }
  };

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set(
      "items",
      JSON.stringify(
        order.map((id) => ({
          product_id: id,
          price: Number(items[id].price.replace(/\D/g, "") || 0),
          quota: Number(items[id].quota.replace(/\D/g, "") || 0) || null,
          // Kosong = ikut HPP menu; 0 sah (mis. menu titipan).
          hpp: items[id].hpp.replace(/\D/g, "")
            ? Number(items[id].hpp.replace(/\D/g, ""))
            : null,
        })),
      ),
    );
    startTransition(() => formAction(form));
  };

  // Menu yang sudah ada di PO tetap tampil walau dinonaktifkan di katalog. Varian hanya tampil
  // bila induknya aktif; induk tanpa varian yang tampil tidak ditampilkan sama sekali.
  const byId = new Map(products.map((p) => [p.id, p]));
  const visibleProducts = products.filter((p) => {
    if (p.variant_label)
      return (
        p.is_active || products.some((c) => c.parent_id === p.id && items[c.id])
      );
    if (p.parent_id)
      return (p.is_active && byId.get(p.parent_id)?.is_active) || items[p.id];
    return p.is_active || items[p.id];
  });
  const variantsOf = (groupId: string) =>
    visibleProducts
      .filter((p) => p.parent_id === groupId)
      .sort((a, b) => a.sort - b.sort);

  /** Pilih semua varian satu induk, atau lepas semuanya bila sudah terpilih semua. */
  const toggleGroup = (kids: PoFormProduct[]) => {
    if (kids.every((k) => items[k.id])) {
      const next = { ...items };
      for (const k of kids) delete next[k.id];
      setItems(next);
      setOrder(order.filter((id) => !kids.some((k) => k.id === id)));
      return;
    }
    const missing = kids.filter((k) => !items[k.id]);
    setItems({
      ...items,
      ...Object.fromEntries(
        missing.map((k) => [
          k.id,
          { price: String(k.base_price), quota: "", hpp: "" },
        ]),
      ),
    });
    setOrder([...order, ...missing.map((k) => k.id)]);
  };

  // Yang bisa dicentang: menu biasa dan varian (induk bervarian hanya pengelompok).
  const selectable = visibleProducts.filter((p) => !p.variant_label);
  const allChosen =
    selectable.length > 0 && selectable.every((p) => items[p.id]);
  const chosenCount = selectable.filter((p) => items[p.id]).length;

  /** Pilih semua menu yang tampil (yang sudah dipilih tetap, harganya tak berubah), atau lepas semua. */
  const toggleAll = () => {
    if (allChosen) {
      setItems({});
      setOrder([]);
      return;
    }
    const missing = selectable.filter((p) => !items[p.id]);
    setItems({
      ...items,
      ...Object.fromEntries(
        missing.map((p) => [
          p.id,
          { price: String(p.base_price), quota: "", hpp: "" },
        ]),
      ),
    });
    setOrder([...order, ...missing.map((p) => p.id)]);
  };

  /** Satu menu (biasa atau varian): kotak centang, lalu harga dan kuota bila terpilih. */
  const productRow = (product: PoFormProduct, label: string) => {
    const selected = items[product.id];
    return (
      <>
        <label className="flex min-h-11 items-center gap-3 font-bold">
          <input
            type="checkbox"
            checked={!!selected}
            onChange={() => toggle(product)}
            className="size-5"
          />
          <span>
            {label}
            {product.addons.length > 0 && (
              <span className="text-ink-soft block text-[0.8125rem] font-normal">
                Add-on: {product.addons.join(", ")}
              </span>
            )}
          </span>
        </label>
        {selected && (
          <div className="mt-2 grid grid-cols-2 gap-3 pl-8">
            <Field label="Harga" htmlFor={`price-${product.id}`}>
              <MoneyInput
                id={`price-${product.id}`}
                name=""
                value={selected.price}
                onChange={(v) =>
                  setItems({
                    ...items,
                    [product.id]: { ...selected, price: v },
                  })
                }
              />
            </Field>
            <Field label="Kuota" htmlFor={`quota-${product.id}`}>
              <input
                id={`quota-${product.id}`}
                inputMode="numeric"
                placeholder="Tanpa batas"
                value={selected.quota}
                onChange={(e) =>
                  setItems({
                    ...items,
                    [product.id]: {
                      ...selected,
                      quota: e.target.value.replace(/\D/g, ""),
                    },
                  })
                }
                className={`${inputClass} tabular-nums`}
              />
            </Field>
            <div className="col-span-2">
              <Field
                label="Modal per porsi (HPP) di PO ini"
                htmlFor={`hpp-${product.id}`}
                hint={
                  product.hpp === null
                    ? "Opsional. HPP menu belum diisi."
                    : `Kosongkan untuk ikut HPP menu (${formatRupiah(product.hpp)}).`
                }
              >
                <MoneyInput
                  id={`hpp-${product.id}`}
                  name=""
                  placeholder="Ikut menu"
                  value={selected.hpp}
                  onChange={(v) =>
                    setItems({
                      ...items,
                      [product.id]: { ...selected, hpp: v },
                    })
                  }
                />
              </Field>
            </div>
          </div>
        )}
      </>
    );
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      {state.error && (
        <p
          role="alert"
          className="bg-pill-negative text-pill-negative-ink rounded-xl p-3 text-sm font-medium"
        >
          {state.error}
        </p>
      )}

      <section className="space-y-5">
        <Field
          label="Nama PO"
          required
          htmlFor="title"
          error={err.title}
          hint="Mis. PO Lebaran, PO Minggu ke-3."
        >
          <input
            id="title"
            name="title"
            defaultValue={initial.title}
            maxLength={80}
            className={inputClass}
          />
        </Field>
        <Field label="Keterangan (opsional)" htmlFor="description">
          <textarea
            id="description"
            name="description"
            rows={2}
            defaultValue={initial.description}
            className={`${inputClass} h-auto py-3`}
          />
        </Field>
      </section>

      <section aria-labelledby="jadwal" className="space-y-5">
        <h2 id="jadwal" className={sectionTitle}>
          Jadwal
        </h2>
        <Field
          label="Tanggal antar/ambil"
          required
          htmlFor="delivery_date_0"
          error={err.dates}
          hint={
            dates.length > 1
              ? "Pemesan memilih salah satu tanggal ini saat checkout. Kuota menu berlaku untuk semua tanggal; tanggal yang sudah dipilih pemesan tidak bisa dihapus."
              : "Semua pesanan dikirim di tanggal ini; bila diubah, pesanan yang sudah masuk ikut pindah. Tambah tanggal agar pemesan bisa memilih."
          }
        >
          <ul className="space-y-2">
            {dates.map((date, index) => (
              <li key={index} className="flex items-center gap-2">
                <input
                  id={`delivery_date_${index}`}
                  name="delivery_dates"
                  type="date"
                  value={date}
                  aria-label={
                    index === 0 ? undefined : `Tanggal pilihan ${index + 1}`
                  }
                  onChange={(e) =>
                    setDates(
                      dates.map((d, i) => (i === index ? e.target.value : d)),
                    )
                  }
                  className={`${inputClass} min-w-0 flex-1`}
                />
                {dates.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setDates(dates.filter((_, i) => i !== index))
                    }
                    aria-label={`Hapus tanggal ${index + 1}`}
                    className={`${textAction} w-11 shrink-0 justify-center px-0`}
                  >
                    <X aria-hidden className="size-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
          {dates.length < 14 && (
            <button
              type="button"
              onClick={() =>
                setDates([
                  ...dates,
                  dates.at(-1) ? addDays(dates.at(-1)!, 1) : "",
                ])
              }
              className={`${textAction} mt-1 -ml-3`}
            >
              <Plus aria-hidden className="size-4" />
              Tambah tanggal
            </button>
          )}
        </Field>

        <Field
          label={`Batas tutup pesanan (${timezoneLabel})`}
          required
          htmlFor="closes_at"
          error={err.closes_at}
          hint="Setelah waktu ini pemesan tidak bisa memesan lagi. Ubah untuk memperpanjang PO."
        >
          <input
            id="closes_at"
            name="closes_at"
            type="datetime-local"
            defaultValue={initial.closes_at}
            className={inputClass}
          />
        </Field>
      </section>

      <section aria-labelledby="terima" className="space-y-4">
        <h2 id="terima" className={sectionTitle}>
          Cara terima
        </h2>
        <label className="flex min-h-11 items-center gap-3 font-semibold">
          <input
            type="checkbox"
            name="allow_pickup"
            defaultChecked={initial.allow_pickup}
            className="size-5"
          />
          Ambil sendiri
        </label>
        <label className="flex min-h-11 items-center gap-3 font-semibold">
          <input
            type="checkbox"
            name="allow_delivery"
            checked={delivery}
            onChange={(e) => setDelivery(e.target.checked)}
            className="size-5"
          />
          Diantar
        </label>
        {delivery && (
          <fieldset className="bg-ground rounded-2xl p-4">
            <legend className="sr-only">Ongkir</legend>
            <p className="text-ink-soft mb-2 text-sm">Ongkir</p>
            <div className="space-y-2">
              {(
                [
                  [
                    "flat",
                    "Ongkir flat",
                    "Satu nominal untuk semua pesanan antar, langsung masuk ke total pemesan.",
                  ],
                  [
                    "dinamis",
                    "Ditentukan per pesanan",
                    "Anda mengisi ongkir tiap pesanan sesudahnya; pemesan dikabari lewat WhatsApp.",
                  ],
                ] as const
              ).map(([value, label, hint]) => (
                <label
                  key={value}
                  className={`has-focus-visible:outline-accent flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3 has-focus-visible:outline-2 ${
                    shippingMode === value ? "border-ink" : "border-line"
                  }`}
                >
                  <input
                    type="radio"
                    name="shipping_mode"
                    value={value}
                    checked={shippingMode === value}
                    onChange={() => setShippingMode(value)}
                    className="mt-1 size-4 shrink-0"
                  />
                  <span>
                    <span className="block font-semibold">{label}</span>
                    <span className="text-ink-soft block text-sm">{hint}</span>
                  </span>
                </label>
              ))}
            </div>
            {shippingMode === "flat" && (
              <div className="mt-4">
                <Field
                  label="Nominal ongkir"
                  htmlFor="shipping_flat_fee"
                  hint="Kosongkan untuk gratis ongkir."
                >
                  <MoneyInput
                    id="shipping_flat_fee"
                    value={flatFee}
                    onChange={setFlatFee}
                  />
                </Field>
              </div>
            )}
          </fieldset>
        )}
        {err.fulfillment && (
          <p className="text-danger text-sm font-semibold">{err.fulfillment}</p>
        )}
        <div className="bg-ground rounded-2xl p-4">
          <p className="text-ink-soft text-sm">Alamat ambil</p>
          <p className="font-semibold">
            {storePickupAddress ?? "Belum diisi di pengaturan toko."}
          </p>
          <label className="mt-3 flex min-h-11 items-center gap-3 font-semibold">
            <input
              type="checkbox"
              checked={customPickup}
              onChange={(e) => setCustomPickup(e.target.checked)}
              className="size-5"
            />
            Pakai alamat lain untuk PO ini
          </label>
          {customPickup && (
            <div className="mt-3 space-y-4">
              <Field label="Alamat ambil PO ini" htmlFor="pickup_address">
                <input
                  id="pickup_address"
                  name="pickup_address"
                  defaultValue={initial.pickup_address}
                  className={inputClass}
                />
              </Field>
              {/* Link lama tetap dipakai sampai owner menandai titik. */}
              <input
                type="hidden"
                name="pickup_maps_url"
                value={initial.pickup_maps_url}
              />
              <LocationPicker
                prefix="pickup"
                initial={initial.pickup_point}
                center={storePickupPoint}
                label="Titik lokasi ambil PO ini (opsional)"
                classes={ownerPicker}
              />
            </div>
          )}
          <div className="mt-4">
            <Field label="Jam ambil (opsional)" htmlFor="pickup_time_note">
              <input
                id="pickup_time_note"
                name="pickup_time_note"
                placeholder="Mis. 10.00–15.00"
                defaultValue={initial.pickup_time_note}
                className={inputClass}
              />
            </Field>
          </div>
        </div>
      </section>

      <section aria-labelledby="menu-po">
        <div className="flex items-center justify-between gap-3">
          <h2 id="menu-po" className={sectionTitle}>
            Menu PO
          </h2>
          {selectable.length > 1 && (
            <button type="button" onClick={toggleAll} className={textAction}>
              {allChosen ? "Lepas semua menu" : "Pilih semua menu"}
            </button>
          )}
        </div>
        <p className="text-ink-soft mt-1 text-sm">
          Centang menu yang dijual. Kuota boleh dikosongkan bila tanpa batas.
          {selectable.length > 1 && (
            <>
              {" "}
              <span aria-live="polite">
                {chosenCount} dari {selectable.length} menu dipilih.
              </span>
            </>
          )}
        </p>
        {visibleProducts.length === 0 && (
          <div className="mt-3">
            <EmptyState
              compact
              level={3}
              icon={UtensilsCrossed}
              title="Belum ada menu"
              action={
                <Link href="/dashboard/menu/baru" className={secondaryButton}>
                  <Plus aria-hidden className="size-4" />
                  Tambah menu
                </Link>
              }
            >
              Buat menu di katalog dulu, lalu pilih yang dijual di PO ini.
            </EmptyState>
          </div>
        )}
        <ul className="divide-line border-line mt-2 divide-y border-b">
          {visibleProducts
            .filter((product) => !product.parent_id)
            .map((product) => {
              if (!product.variant_label)
                return (
                  <li key={product.id} className="py-3">
                    {productRow(product, product.name)}
                  </li>
                );
              const kids = variantsOf(product.id);
              if (kids.length === 0) return null;
              return (
                <li key={product.id} className="py-3">
                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{product.name}</p>
                      <p className="text-ink-soft text-[0.8125rem]">
                        {product.variant_label}: {kids.length} varian
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleGroup(kids)}
                      className={textAction}
                    >
                      {kids.every((k) => items[k.id])
                        ? "Lepas semua"
                        : "Pilih semua"}
                    </button>
                  </div>
                  <ul className="divide-line border-line mt-1 ml-3 divide-y border-l-2 pl-3">
                    {kids.map((kid) => (
                      <li key={kid.id} className="py-2">
                        {productRow(kid, kid.variant_name ?? kid.name)}
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
        </ul>
        {err.items && (
          <p className="text-danger mt-2 text-sm font-semibold">{err.items}</p>
        )}
      </section>

      <fieldset>
        <legend className={`${sectionTitle} mb-3`}>Status</legend>
        <div className="space-y-2">
          {STATUS_OPTIONS.map(([value, label, hint]) => {
            const blocked = value === "open" && openPo !== null;
            // Label PRO hanya untuk toko non-PRO yang sudah punya PO lain yang sedang dibuka.
            const pro = value === "open" && !multiPo && openPo !== null;
            return (
              <label
                key={value}
                className={`has-focus-visible:outline-accent bg-ground flex items-start gap-3 rounded-xl border-2 p-3 has-focus-visible:outline-2 ${
                  status === value ? "border-ink" : "border-line"
                } ${blocked ? "text-ink-soft" : "cursor-pointer"}`}
              >
                <input
                  type="radio"
                  name="status"
                  value={value}
                  checked={status === value}
                  onChange={() => setStatus(value)}
                  disabled={blocked}
                  aria-describedby={blocked ? "status-blocked" : undefined}
                  className="mt-1 size-5"
                />
                <span>
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{label}</span>
                    {pro && <ProBadge />}
                  </span>
                  <span className="text-ink-soft block text-sm">{hint}</span>
                  {pro && (
                    <span className="text-ink-soft mt-1 block text-sm">
                      Membuka beberapa PO sekaligus tersedia di paket PRO.
                    </span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
        {openPo && (
          <p id="status-blocked" className="mt-2 text-sm">
            Hanya satu PO yang bisa dibuka.{" "}
            <Link
              href={`/dashboard/po/${openPo.id}/ubah`}
              className="font-semibold underline"
            >
              {openPo.title}
            </Link>{" "}
            masih dibuka; tutup PO itu dulu untuk membuka PO ini.
          </p>
        )}
        {err.status && (
          <p className="text-danger mt-2 text-sm font-semibold">{err.status}</p>
        )}
      </fieldset>

      <div className="border-line bg-frame sticky bottom-0 -mx-4 flex gap-2 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:-mx-8 lg:px-8">
        <Link
          href="/dashboard/po"
          className="border-control bg-ground hover:bg-field inline-flex h-12 items-center justify-center rounded-full border px-5 font-semibold transition-colors"
        >
          Batal
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="bg-accent text-accent-ink hover:bg-accent/90 flex h-12 flex-1 items-center justify-center rounded-full font-semibold transition-colors disabled:opacity-70"
        >
          {pending ? <Saving /> : submitLabel}
        </button>
      </div>
    </form>
  );
}
