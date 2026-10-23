"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { X } from "lucide-react";
import type { PoState } from "@/app/dashboard/po/actions";
import { formatShortDate } from "@/lib/domain/format";
import { Field, MoneyInput, inputClass, sectionTitle } from "./fields";

export type PoFormProduct = {
  id: string;
  name: string;
  base_price: number;
  is_active: boolean;
};
export type PoFormItem = {
  product_id: string;
  price: number;
  quota_per_date: number | null;
};

export type PoFormInitial = {
  title: string;
  description: string;
  status: "draft" | "open" | "closed";
  date_mode: "fixed" | "range";
  fixed_date: string;
  range_start: string;
  range_end: string;
  min_lead_days: number;
  blocked_dates: string[];
  closes_at: string; // datetime-local di zona toko
  allow_pickup: boolean;
  allow_delivery: boolean;
  pickup_address: string;
  pickup_maps_url: string;
  pickup_time_note: string;
  items: PoFormItem[];
};

type Props = {
  action: (prev: PoState, form: FormData) => Promise<PoState>;
  initial: PoFormInitial;
  products: PoFormProduct[];
  timezoneLabel: string;
  storePickupAddress: string | null;
  submitLabel: string;
};

const STATUS_OPTIONS = [
  ["draft", "Draf", "Belum terlihat oleh pemesan."],
  ["open", "Dibuka", "Pemesan bisa memesan sampai batas tutup."],
  [
    "closed",
    "Ditutup",
    "Terlihat sebagai PO tutup; pemesan diarahkan ke WhatsApp.",
  ],
] as const;

export function PoForm({
  action,
  initial,
  products,
  timezoneLabel,
  storePickupAddress,
  submitLabel,
}: Props) {
  const [state, formAction, pending] = useActionState(action, {} as PoState);
  const [mode, setMode] = useState(initial.date_mode);
  const [blocked, setBlocked] = useState<string[]>(initial.blocked_dates);
  const [blockInput, setBlockInput] = useState("");
  const [status, setStatus] = useState(initial.status);
  const [items, setItems] = useState<
    Record<string, { price: string; quota: string }>
  >(() =>
    Object.fromEntries(
      initial.items.map((i) => [
        i.product_id,
        {
          price: String(i.price),
          quota: i.quota_per_date ? String(i.quota_per_date) : "",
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
        [product.id]: { price: String(product.base_price), quota: "" },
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
          quota_per_date:
            Number(items[id].quota.replace(/\D/g, "") || 0) || null,
        })),
      ),
    );
    form.set("blocked_dates", blocked.join(","));
    startTransition(() => formAction(form));
  };

  // Menu yang sudah ada di PO tetap tampil walau dinonaktifkan di katalog.
  const visibleProducts = products.filter((p) => p.is_active || items[p.id]);

  return (
    <form onSubmit={submit} noValidate className="space-y-8">
      {state.error && (
        <p
          role="alert"
          className="border-danger text-danger rounded-md border-2 p-3 font-semibold"
        >
          {state.error}
        </p>
      )}

      <section className="space-y-5">
        <Field
          label="Nama PO"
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
        <fieldset>
          <legend className="mb-2 font-semibold">Tanggal kirim</legend>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["fixed", "Satu tanggal"],
                ["range", "Pemesan memilih"],
              ] as const
            ).map(([value, label]) => (
              <label
                key={value}
                className={`has-focus-visible:outline-accent flex h-12 cursor-pointer items-center justify-center rounded-md border-2 px-2 text-center font-semibold has-focus-visible:outline-2 ${
                  mode === value
                    ? "border-ink bg-ink text-ground"
                    : "border-line"
                }`}
              >
                <input
                  type="radio"
                  name="date_mode"
                  value={value}
                  checked={mode === value}
                  onChange={() => setMode(value)}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        {mode === "fixed" ? (
          <Field label="Tanggal kirim" htmlFor="fixed_date" error={err.dates}>
            <input
              id="fixed_date"
              name="fixed_date"
              type="date"
              defaultValue={initial.fixed_date}
              className={inputClass}
            />
          </Field>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Mulai" htmlFor="range_start" error={err.dates}>
                <input
                  id="range_start"
                  name="range_start"
                  type="date"
                  defaultValue={initial.range_start}
                  className={inputClass}
                />
              </Field>
              <Field label="Sampai" htmlFor="range_end">
                <input
                  id="range_end"
                  name="range_end"
                  type="date"
                  defaultValue={initial.range_end}
                  className={inputClass}
                />
              </Field>
            </div>
            <Field
              label="Pesan paling lambat (hari sebelum kirim)"
              htmlFor="min_lead_days"
              hint="1 berarti pesanan untuk besok masih bisa masuk hari ini."
            >
              <input
                id="min_lead_days"
                name="min_lead_days"
                type="number"
                inputMode="numeric"
                min={0}
                max={60}
                defaultValue={initial.min_lead_days}
                className={inputClass}
              />
            </Field>
            <div>
              <label
                htmlFor="block_date"
                className="mb-1.5 block font-semibold"
              >
                Tanggal libur (opsional)
              </label>
              <div className="flex gap-2">
                <input
                  id="block_date"
                  type="date"
                  value={blockInput}
                  onChange={(e) => setBlockInput(e.target.value)}
                  className={inputClass}
                />
                <button
                  type="button"
                  disabled={!blockInput}
                  onClick={() => {
                    if (!blocked.includes(blockInput))
                      setBlocked([...blocked, blockInput].sort());
                    setBlockInput("");
                  }}
                  className="border-accent text-accent disabled:border-line disabled:text-ink-soft inline-flex h-12 shrink-0 items-center rounded-md border-2 px-4 font-bold"
                >
                  Tambah
                </button>
              </div>
              {blocked.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {blocked.map((d) => (
                    <li key={d}>
                      <button
                        type="button"
                        onClick={() =>
                          setBlocked(blocked.filter((b) => b !== d))
                        }
                        aria-label={`Hapus ${formatShortDate(d)} dari tanggal libur`}
                        className="bg-field inline-flex h-10 items-center gap-1 rounded-md px-3 text-sm font-semibold"
                      >
                        {formatShortDate(d)}
                        <X aria-hidden className="size-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}

        <Field
          label={`Batas tutup pesanan (${timezoneLabel})`}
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
            defaultChecked={initial.allow_delivery}
            className="size-5"
          />
          Diantar (ongkir dikonfirmasi lewat WhatsApp)
        </label>
        {err.fulfillment && (
          <p className="text-danger text-sm font-semibold">{err.fulfillment}</p>
        )}
        <div className="bg-field rounded-md p-4">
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
              <Field
                label="Link Google Maps (opsional)"
                htmlFor="pickup_maps_url"
              >
                <input
                  id="pickup_maps_url"
                  name="pickup_maps_url"
                  type="url"
                  defaultValue={initial.pickup_maps_url}
                  className={inputClass}
                />
              </Field>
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
        <h2 id="menu-po" className={sectionTitle}>
          Menu PO
        </h2>
        <p className="text-ink-soft mt-1 text-sm">
          Centang menu yang dijual. Kuota per tanggal kirim boleh dikosongkan.
        </p>
        {visibleProducts.length === 0 && (
          <p className="mt-3">
            Belum ada menu.{" "}
            <Link
              href="/dashboard/menu/baru"
              className="text-accent font-semibold underline"
            >
              Tambah menu dulu
            </Link>
            .
          </p>
        )}
        <ul className="divide-line border-line mt-2 divide-y border-b">
          {visibleProducts.map((product) => {
            const selected = items[product.id];
            return (
              <li key={product.id} className="py-3">
                <label className="flex min-h-11 items-center gap-3 font-bold">
                  <input
                    type="checkbox"
                    checked={!!selected}
                    onChange={() => toggle(product)}
                    className="size-5"
                  />
                  {product.name}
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
                    <Field
                      label="Kuota / tanggal"
                      htmlFor={`quota-${product.id}`}
                    >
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
                  </div>
                )}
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
          {STATUS_OPTIONS.map(([value, label, hint]) => (
            <label
              key={value}
              className={`has-focus-visible:outline-accent flex cursor-pointer items-start gap-3 rounded-md border-2 p-3 has-focus-visible:outline-2 ${
                status === value ? "border-ink" : "border-line"
              }`}
            >
              <input
                type="radio"
                name="status"
                value={value}
                checked={status === value}
                onChange={() => setStatus(value)}
                className="mt-1 size-5"
              />
              <span>
                <span className="block font-bold">{label}</span>
                <span className="text-ink-soft block text-sm">{hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="border-line bg-ground sticky bottom-0 -mx-4 flex gap-2 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Link
          href="/dashboard/po"
          className="border-line inline-flex h-12 items-center justify-center rounded-md border-2 px-5 font-bold"
        >
          Batal
        </Link>
        <button
          type="submit"
          disabled={pending}
          className="bg-accent text-accent-ink flex h-12 flex-1 items-center justify-center rounded-md text-lg font-bold disabled:opacity-70"
        >
          {pending ? "Menyimpan…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
