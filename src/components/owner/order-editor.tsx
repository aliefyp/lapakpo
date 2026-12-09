"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState } from "react";
import { Minus, Plus, Search, X } from "lucide-react";
import type { EditorState } from "@/app/dashboard/pesanan/actions";
import { AddonPicker } from "@/components/owner/addon-picker";
import { useCustomerSuggest } from "@/components/owner/customer-suggest";
import {
  addLine,
  cartLines,
  itemQty,
  orderItems,
  type Cart,
} from "@/lib/cart/lines";
import type { AddonSnap } from "@/lib/domain/addons";
import { formatDate, formatRupiah } from "@/lib/domain/format";
import { orderTotals } from "@/lib/domain/pricing";
import { displayWa } from "@/lib/domain/whatsapp";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  type OrderStatus,
  type PaymentStatusKey,
} from "@/lib/domain/status";
import type { EditorMenuItem } from "@/lib/owner";
import { Field, MoneyInput, inputClass, sectionTitle } from "./fields";
import { ownerPicker, Saving } from "./ui";
import { LocationPicker } from "@/components/location-picker";
import { parsePoint, type Point } from "@/lib/domain/location";
import { useResultToast } from "./use-result-toast";

export type EditorInitial = {
  customer_name: string;
  customer_wa: string;
  fulfillment: "pickup" | "delivery" | null;
  address: string;
  address_note: string;
  address_point: Point | null;
  delivery_date: string;
  time_note: string;
  notes: string;
  internal_note: string;
  shipping_fee: number | null;
  discount: number;
  status: OrderStatus;
  payment_status: PaymentStatusKey;
  paid_amount: number;
  payment_method: string;
  /** Kunci baris (lineKey: menu + add-on) → qty. */
  items: Cart;
};

type Props = {
  action: (prev: EditorState, form: FormData) => Promise<EditorState>;
  initial: EditorInitial;
  menu: EditorMenuItem[];
  /** Nama dan harga baris lama yang tidak lagi ada di menu PO. */
  legacy?: { id: string; name: string; price: number }[];
  /** Salinan add-on di pesanan ini (harga lama), termasuk yang kini nonaktif. */
  knownAddons?: AddonSnap[];
  submitLabel: string;
  cancelHref: string;
  /** Tanggal antar/ambil PO. Lebih dari satu: owner memilih tanggal pesanan ini. */
  dates: string[];
  /** Hanya untuk pesanan manual: pilihan PO, mengganti PO memuat ulang menu. */
  poPicker?: { options: { id: string; title: string }[]; value: string };
  /** Hanya untuk pesanan baru: saran pelanggan saat mengetik nama atau nomor. */
  suggestCustomers?: boolean;
  /** Titik toko: pusat awal peta. */
  storePoint?: Point | null;
};

export function OrderEditor({
  action,
  initial,
  menu,
  legacy = [],
  knownAddons = [],
  submitLabel,
  cancelHref,
  dates,
  poPicker,
  suggestCustomers = false,
  storePoint,
}: Props) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(
    action,
    {} as EditorState,
  );
  useResultToast(state);
  const [qty, setQty] = useState<Cart>(initial.items);
  const [query, setQuery] = useState("");
  const [fulfillment, setFulfillment] = useState(initial.fulfillment);
  // Kolom pemesan terkendali supaya memilih saran pelanggan bisa mengisinya sekaligus.
  const [name, setName] = useState(initial.customer_name);
  const [wa, setWa] = useState(initial.customer_wa);
  const [address, setAddress] = useState(initial.address);
  const [addressNote, setAddressNote] = useState(initial.address_note);
  const [addressPoint, setAddressPoint] = useState(initial.address_point);
  const suggest = useCustomerSuggest((customer) => {
    setName(customer.name);
    setWa(displayWa(customer.wa));
    if (customer.fulfillment) setFulfillment(customer.fulfillment);
    setAddress(customer.address ?? "");
    setAddressNote(customer.address_note ?? "");
    setAddressPoint(parsePoint(customer.address_lat, customer.address_lng));
  });
  // Kosong = ongkir belum diisi; "0" = gratis ongkir.
  const [shipping, setShipping] = useState(
    initial.shipping_fee === null ? "" : String(initial.shipping_fee),
  );
  const [discount, setDiscount] = useState(String(initial.discount || ""));
  const [payment, setPayment] = useState<PaymentStatusKey>(
    initial.payment_status,
  );
  const [paid, setPaid] = useState(String(initial.paid_amount || ""));

  const rows = [
    ...menu,
    ...legacy
      .filter((l) => !menu.some((m) => m.id === l.id))
      .map((l) => ({ ...l, remaining: null, addons: [] as AddonSnap[] })),
  ];
  // Harga add-on: salinan di pesanan ini lebih dulu (harga lama), lalu harga dari daftar add-on.
  const addonById = new Map<string, AddonSnap>(
    [...rows.flatMap((r) => r.addons), ...knownAddons].map((a) => [a.id, a]),
  );
  const priceOf = new Map(rows.map((r) => [r.id, r.price]));
  const lines = cartLines(qty)
    .filter((l) => priceOf.has(l.poItemId))
    .map((l) => ({
      price: priceOf.get(l.poItemId)!,
      qty: l.qty,
      addons: l.addonIds.flatMap((id) => {
        const addon = addonById.get(id);
        return addon ? [addon] : [];
      }),
    }));
  // Ringkasan untuk ditinjau sebelum disimpan: urut seperti daftar menu, bukan urut ditambahkan.
  const rowOrder = new Map(rows.map((r, i) => [r.id, i]));
  const summary = cartLines(qty)
    .filter((l) => priceOf.has(l.poItemId))
    .sort((a, b) => rowOrder.get(a.poItemId)! - rowOrder.get(b.poItemId)!)
    .map((l) => {
      const addons = l.addonIds.flatMap((id) => {
        const addon = addonById.get(id);
        return addon ? [addon] : [];
      });
      return {
        key: l.key,
        name: rows[rowOrder.get(l.poItemId)!].name,
        addonNames: addons.map((a) => a.name).join(", "),
        unit:
          priceOf.get(l.poItemId)! + addons.reduce((n, a) => n + a.price, 0),
        qty: l.qty,
      };
    });
  const portions = summary.reduce((n, l) => n + l.qty, 0);
  const setLine = (key: string, value: number) => {
    const next = { ...qty };
    if (value > 0) next[key] = value;
    else delete next[key];
    setQty(next);
  };
  const digits = (v: string) => Number(v.replace(/\D/g, "") || 0);
  const totals = orderTotals({
    lines,
    shippingFee: digits(shipping),
    discount: digits(discount),
    paymentStatus: payment,
    paidAmount: digits(paid),
  });
  const err = state.fields ?? {};
  const needle = query.trim().toLowerCase();
  const shown = needle
    ? rows.filter((r) => r.name.toLowerCase().includes(needle))
    : rows;
  const hasHead = Boolean(state.error || poPicker);

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("items", JSON.stringify(orderItems(qty)));
    startTransition(() => formAction(form));
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      className="grid gap-y-8 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] lg:gap-x-10"
    >
      {hasHead && (
        <div className="space-y-8 lg:col-start-1 lg:row-start-1">
          {state.error && (
            <p
              role="alert"
              className="bg-pill-negative text-pill-negative-ink rounded-xl p-3 text-sm font-medium"
            >
              {state.error}
            </p>
          )}

          {poPicker && (
            <Field label="Pre Order" required htmlFor="po" error={err.po}>
              <select
                id="po"
                name="po"
                value={poPicker.value}
                onChange={(e) => {
                  const url = new URL(window.location.href);
                  url.searchParams.set("po", e.target.value);
                  router.replace(`${url.pathname}${url.search}`, {
                    scroll: false,
                  });
                }}
                className={inputClass}
              >
                {poPicker.options.map((po) => (
                  <option key={po.id} value={po.id}>
                    {po.title}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>
      )}

      <section
        aria-labelledby="isi-pesanan"
        className="lg:border-line lg:bg-ground lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:flex lg:max-h-[calc(100dvh-3rem)] lg:flex-col lg:self-start lg:rounded-2xl lg:border lg:p-4"
      >
        <h2 id="isi-pesanan" className={sectionTitle}>
          Isi pesanan
        </h2>
        {portions > 0 && (
          <p className="text-ink-soft mt-1 text-sm tabular-nums">
            {portions} porsi dipilih dari {summary.length} menu
          </p>
        )}
        <div className="relative mt-2">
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
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault();
            }}
            autoComplete="off"
            className={`${inputClass} pl-9`}
          />
        </div>
        {needle && shown.length === 0 && (
          <p role="status" className="text-ink-soft mt-3 text-sm">
            Tidak ada menu bernama “{query.trim()}”.
          </p>
        )}
        <ul className="divide-line border-line mt-2 divide-y border-b lg:min-h-0 lg:overflow-y-auto">
          {shown.map((row) => {
            const value = qty[row.id] ?? 0;
            const total = itemQty(qty, row.id);
            const over = row.remaining !== null && total > row.remaining;
            const addonLines = cartLines(qty).filter(
              (l) => l.poItemId === row.id && l.addonIds.length > 0,
            );
            return (
              <li key={row.id} className="py-3">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-bold">{row.name}</p>
                    <p className="text-ink-soft flex flex-wrap gap-x-3 text-sm tabular-nums">
                      <span>{formatRupiah(row.price)}</span>
                      {row.remaining !== null && (
                        <span>Sisa {row.remaining}</span>
                      )}
                    </p>
                    {over && (
                      <p className="text-danger text-sm font-semibold">
                        Melebihi sisa kuota ({row.remaining}). Tetap bisa
                        disimpan.
                      </p>
                    )}
                  </div>
                  <Stepper
                    label={row.name}
                    value={value}
                    onChange={(v) => setLine(row.id, v)}
                  />
                </div>
                {addonLines.map((line) => {
                  const names = line.addonIds
                    .map((id) => addonById.get(id)?.name ?? "add-on")
                    .join(", ");
                  return (
                    <div
                      key={line.key}
                      className="mt-2 flex items-center gap-3 pl-4"
                    >
                      <p className="text-ink-soft min-w-0 flex-1 text-sm">
                        <span className="text-ink font-semibold">
                          + {names}
                        </span>
                        <span className="block tabular-nums">
                          {formatRupiah(
                            row.price +
                              line.addonIds.reduce(
                                (sum, id) =>
                                  sum + (addonById.get(id)?.price ?? 0),
                                0,
                              ),
                          )}{" "}
                          per porsi
                        </span>
                      </p>
                      <Stepper
                        label={`${row.name} + ${names}`}
                        value={line.qty}
                        onChange={(v) => setLine(line.key, v)}
                      />
                    </div>
                  );
                })}
                {row.addons.length > 0 && (
                  <div className="mt-1">
                    <AddonPicker
                      name={row.name}
                      addons={row.addons}
                      onPick={(ids) => setQty(addLine(qty, row.id, ids, 1))}
                    />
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

      <div
        className={`space-y-8 lg:col-start-1 ${hasHead ? "lg:row-start-2" : "lg:row-start-1"}`}
      >
        <section aria-labelledby="pemesan" className="space-y-5">
          <h2 id="pemesan" className={sectionTitle}>
            Pemesan
          </h2>
          {suggestCustomers && suggest.status}
          <Field label="Nama" required htmlFor="name" error={err.name}>
            <div className="relative">
              <input
                id="name"
                name="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (suggestCustomers) suggest.type("name", e.target.value);
                }}
                {...(suggestCustomers ? suggest.inputProps("name") : {})}
                className={inputClass}
              />
              {suggestCustomers && suggest.list("name")}
            </div>
          </Field>
          <Field label="Nomor WhatsApp" required htmlFor="wa" error={err.wa}>
            <div className="relative">
              <input
                id="wa"
                name="wa"
                type="tel"
                inputMode="tel"
                value={wa}
                onChange={(e) => {
                  setWa(e.target.value);
                  if (suggestCustomers) suggest.type("wa", e.target.value);
                }}
                {...(suggestCustomers ? suggest.inputProps("wa") : {})}
                placeholder="0812 3456 7890"
                className={inputClass}
              />
              {suggestCustomers && suggest.list("wa")}
            </div>
          </Field>
          {dates.length > 1 ? (
            <Field
              label="Tanggal antar/ambil"
              required
              htmlFor="delivery_date"
              error={err.delivery_date}
            >
              <select
                id="delivery_date"
                name="delivery_date"
                defaultValue={initial.delivery_date}
                className={inputClass}
              >
                {dates.map((d) => (
                  <option key={d} value={d}>
                    {formatDate(d)}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <p className="bg-ground rounded-xl px-3 py-2 text-sm">
              Tanggal kirim{" "}
              <span className="font-semibold">
                {formatDate(initial.delivery_date)}
              </span>
              , mengikuti PO. Ubah tanggal di halaman PO bila semua pesanan
              pindah hari.
            </p>
          )}
          <fieldset>
            <legend className="mb-2 font-semibold">Cara terima</legend>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["pickup", "Ambil sendiri"],
                  ["delivery", "Diantar"],
                ] as const
              ).map(([value, label]) => (
                <label
                  key={value}
                  className={`has-focus-visible:outline-accent bg-ground flex h-12 cursor-pointer items-center justify-center rounded-xl border-2 font-semibold has-focus-visible:outline-2 ${
                    fulfillment === value
                      ? "border-ink bg-ink text-ground"
                      : "border-line"
                  }`}
                >
                  <input
                    type="radio"
                    name="fulfillment"
                    value={value}
                    checked={fulfillment === value}
                    onChange={() => setFulfillment(value)}
                    className="sr-only"
                  />
                  {label}
                </label>
              ))}
            </div>
            {err.fulfillment && (
              <p className="text-danger mt-1.5 text-sm font-semibold">
                {err.fulfillment}
              </p>
            )}
          </fieldset>
          {fulfillment === "delivery" && (
            <>
              <Field
                label="Alamat pengantaran"
                required
                htmlFor="address"
                error={err.address}
              >
                <textarea
                  id="address"
                  name="address"
                  rows={3}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className={`${inputClass} h-auto py-3`}
                />
              </Field>
              <Field label="Patokan" htmlFor="address_note">
                <input
                  id="address_note"
                  name="address_note"
                  value={addressNote}
                  onChange={(e) => setAddressNote(e.target.value)}
                  className={inputClass}
                />
              </Field>
              <LocationPicker
                // Memilih pelanggan mengganti titiknya.
                key={
                  addressPoint
                    ? `${addressPoint.lat},${addressPoint.lng}`
                    : "none"
                }
                prefix="address"
                initial={addressPoint}
                center={storePoint}
                label="Titik lokasi (opsional)"
                classes={ownerPicker}
              />
            </>
          )}
          <Field label="Jam ambil / antar" htmlFor="time_note">
            <input
              id="time_note"
              name="time_note"
              defaultValue={initial.time_note}
              className={inputClass}
            />
          </Field>
          <Field label="Catatan pemesan" htmlFor="notes">
            <textarea
              id="notes"
              name="notes"
              rows={2}
              defaultValue={initial.notes}
              className={`${inputClass} h-auto py-3`}
            />
          </Field>
        </section>

        <section aria-labelledby="ringkasan" className="space-y-3">
          <h2 id="ringkasan" className={sectionTitle}>
            Ringkasan pesanan
          </h2>
          {summary.length === 0 ? (
            <p className="text-ink-soft bg-ground rounded-xl px-3 py-2 text-sm">
              Belum ada menu dipilih.
            </p>
          ) : (
            <ul className="bg-ground divide-line divide-y rounded-2xl px-4">
              {summary.map((line) => (
                <li key={line.key} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{line.name}</p>
                    {line.addonNames && (
                      <p className="text-ink-soft text-sm">
                        + {line.addonNames}
                      </p>
                    )}
                    <p className="text-ink-soft text-sm tabular-nums">
                      {line.qty} × {formatRupiah(line.unit)}
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums">
                    {formatRupiah(line.unit * line.qty)}
                  </p>
                  <button
                    type="button"
                    aria-label={`Hapus ${line.name}${line.addonNames ? ` + ${line.addonNames}` : ""} dari pesanan`}
                    onClick={() => setLine(line.key, 0)}
                    className="text-ink-soft hover:bg-active hover:text-ink -mr-2 grid size-11 shrink-0 place-items-center rounded-full"
                  >
                    <X aria-hidden className="size-5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="tagihan" className="space-y-5">
          <h2 id="tagihan" className={sectionTitle}>
            Tagihan & status
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {fulfillment === "delivery" && (
              <Field label="Ongkir" htmlFor="shipping_fee">
                <MoneyInput
                  id="shipping_fee"
                  value={shipping}
                  onChange={setShipping}
                />
              </Field>
            )}
            <Field label="Diskon" htmlFor="discount">
              <MoneyInput
                id="discount"
                value={discount}
                onChange={setDiscount}
              />
            </Field>
          </div>
          <dl className="bg-ground space-y-1 rounded-2xl p-4 tabular-nums">
            <div className="flex justify-between">
              <dt className="text-ink-soft">Subtotal</dt>
              <dd>{formatRupiah(totals.subtotal)}</dd>
            </div>
            <div className="flex justify-between text-lg font-semibold">
              <dt>Total</dt>
              <dd className="text-2xl leading-none">
                {formatRupiah(totals.total)}
              </dd>
            </div>
            {payment === "dp" && (
              <div className="flex justify-between">
                <dt className="text-ink-soft">Sisa tagihan</dt>
                <dd className="font-semibold">{formatRupiah(totals.due)}</dd>
              </div>
            )}
          </dl>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Pembayaran" htmlFor="payment_status">
              <select
                id="payment_status"
                name="payment_status"
                value={payment}
                onChange={(e) => setPayment(e.target.value as PaymentStatusKey)}
                className={inputClass}
              >
                {Object.entries(PAYMENT_STATUS_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Metode" htmlFor="payment_method">
              <select
                id="payment_method"
                name="payment_method"
                defaultValue={initial.payment_method}
                className={inputClass}
              >
                <option value="">Belum diisi</option>
                {Object.entries(PAYMENT_METHOD_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          {payment === "dp" && (
            <Field label="Jumlah DP" htmlFor="paid_amount">
              <MoneyInput id="paid_amount" value={paid} onChange={setPaid} />
            </Field>
          )}
          <Field label="Status pesanan" htmlFor="status">
            <select
              id="status"
              name="status"
              defaultValue={initial.status}
              className={inputClass}
            >
              {Object.entries(ORDER_STATUS_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <Field
            label="Catatan internal (hanya terlihat owner)"
            htmlFor="internal_note"
          >
            <textarea
              id="internal_note"
              name="internal_note"
              rows={2}
              defaultValue={initial.internal_note}
              className={`${inputClass} h-auto py-3`}
            />
          </Field>
        </section>

        <div className="border-line bg-frame sticky bottom-0 -mx-4 flex gap-2 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:-mx-8 lg:px-8">
          <Link
            href={cancelHref}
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
      </div>
    </form>
  );
}

function Stepper({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  // Draft teks saat diketik; null berarti mengikuti `value`. Nilai baru
  // di-commit saat blur atau Enter, supaya kosong/sementara tidak langsung
  // menghapus baris pesanan.
  const [draft, setDraft] = useState<string | null>(null);
  const commit = (raw: string) => {
    const next = Number(raw.replace(/\D/g, "") || 0);
    setDraft(null);
    if (next !== value) onChange(next);
  };
  return (
    <div className="border-control bg-ground flex shrink-0 items-center rounded-full border">
      <button
        type="button"
        aria-label={`Kurangi ${label}`}
        disabled={value === 0}
        onClick={() => onChange(value - 1)}
        className="text-ink disabled:text-line grid size-11 place-items-center"
      >
        <Minus aria-hidden className="size-5" />
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label={`Jumlah ${label}`}
        value={draft ?? String(value)}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, ""))}
        onBlur={(e) => commit(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
        }}
        className="text-ink focus:ring-ink/20 w-14 [appearance:textfield] rounded-md bg-transparent text-center text-lg font-bold tabular-nums outline-none focus:ring-2 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <button
        type="button"
        aria-label={`Tambah ${label}`}
        onClick={() => onChange(value + 1)}
        className="text-ink grid size-11 place-items-center"
      >
        <Plus aria-hidden className="size-5" />
      </button>
    </div>
  );
}
