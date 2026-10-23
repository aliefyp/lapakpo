"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState } from "react";
import { Minus, Plus } from "lucide-react";
import type { EditorState } from "@/app/dashboard/pesanan/actions";
import { formatRupiah } from "@/lib/domain/format";
import { orderTotals } from "@/lib/domain/pricing";
import {
  ORDER_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS_LABEL,
  type OrderStatus,
  type PaymentStatusKey,
} from "@/lib/domain/status";
import type { EditorMenuItem } from "@/lib/owner";

export type EditorInitial = {
  customer_name: string;
  customer_wa: string;
  fulfillment: "pickup" | "delivery" | null;
  address: string;
  address_note: string;
  delivery_date: string;
  time_note: string;
  notes: string;
  internal_note: string;
  shipping_fee: number;
  discount: number;
  status: OrderStatus;
  payment_status: PaymentStatusKey;
  paid_amount: number;
  payment_method: string;
  items: Record<string, number>;
};

type Props = {
  action: (prev: EditorState, form: FormData) => Promise<EditorState>;
  initial: EditorInitial;
  menu: EditorMenuItem[];
  /** Nama dan harga baris lama yang tidak lagi ada di menu PO. */
  legacy?: { id: string; name: string; price: number }[];
  submitLabel: string;
  cancelHref: string;
  /** Hanya untuk pesanan manual: pilihan PO, mengganti PO memuat ulang menu. */
  poPicker?: { options: { id: string; title: string }[]; value: string };
};

export function OrderEditor({
  action,
  initial,
  menu,
  legacy = [],
  submitLabel,
  cancelHref,
  poPicker,
}: Props) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(
    action,
    {} as EditorState,
  );
  const [qty, setQty] = useState<Record<string, number>>(initial.items);
  const [fulfillment, setFulfillment] = useState(initial.fulfillment);
  const [shipping, setShipping] = useState(String(initial.shipping_fee || ""));
  const [discount, setDiscount] = useState(String(initial.discount || ""));
  const [payment, setPayment] = useState<PaymentStatusKey>(
    initial.payment_status,
  );
  const [paid, setPaid] = useState(String(initial.paid_amount || ""));

  const rows = [
    ...menu,
    ...legacy
      .filter((l) => !menu.some((m) => m.id === l.id))
      .map((l) => ({ ...l, remaining: null })),
  ];
  const lines = rows
    .filter((r) => (qty[r.id] ?? 0) > 0)
    .map((r) => ({ price: r.price, qty: qty[r.id] }));
  const digits = (v: string) => Number(v.replace(/\D/g, "") || 0);
  const totals = orderTotals({
    lines,
    shippingFee: digits(shipping),
    discount: digits(discount),
    paymentStatus: payment,
    paidAmount: digits(paid),
  });
  const err = state.fields ?? {};

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    form.set("items", JSON.stringify(qty));
    startTransition(() => formAction(form));
  };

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

      {poPicker && (
        <Field label="PO" htmlFor="po" error={err.po}>
          <select
            id="po"
            name="po"
            value={poPicker.value}
            onChange={(e) => {
              const url = new URL(window.location.href);
              url.searchParams.set("po", e.target.value);
              router.replace(`${url.pathname}${url.search}`, { scroll: false });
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

      <section aria-labelledby="isi-pesanan">
        <h2 id="isi-pesanan" className={sectionTitle}>
          Isi pesanan
        </h2>
        <ul className="divide-line border-line mt-2 divide-y border-b">
          {rows.map((row) => {
            const value = qty[row.id] ?? 0;
            const over = row.remaining !== null && value > row.remaining;
            return (
              <li key={row.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{row.name}</p>
                  <p className="text-ink-soft text-sm tabular-nums">
                    {formatRupiah(row.price)}
                    {row.remaining !== null && ` · sisa ${row.remaining}`}
                  </p>
                  {over && (
                    <p className="text-danger text-sm font-semibold">
                      Melebihi sisa kuota ({row.remaining}). Tetap bisa
                      disimpan.
                    </p>
                  )}
                </div>
                <div className="border-line flex items-center rounded-md border-2">
                  <button
                    type="button"
                    aria-label={`Kurangi ${row.name}`}
                    disabled={value === 0}
                    onClick={() => setQty({ ...qty, [row.id]: value - 1 })}
                    className="text-ink disabled:text-line grid size-11 place-items-center"
                  >
                    <Minus aria-hidden className="size-5" />
                  </button>
                  <output
                    aria-live="polite"
                    className="min-w-8 text-center text-lg font-bold tabular-nums"
                  >
                    {value}
                  </output>
                  <button
                    type="button"
                    aria-label={`Tambah ${row.name}`}
                    onClick={() => setQty({ ...qty, [row.id]: value + 1 })}
                    className="text-ink grid size-11 place-items-center"
                  >
                    <Plus aria-hidden className="size-5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        {err.items && (
          <p className="text-danger mt-2 text-sm font-semibold">{err.items}</p>
        )}
      </section>

      <section aria-labelledby="pemesan" className="space-y-5">
        <h2 id="pemesan" className={sectionTitle}>
          Pemesan
        </h2>
        <Field label="Nama" htmlFor="name" error={err.name}>
          <input
            id="name"
            name="name"
            defaultValue={initial.customer_name}
            className={inputClass}
          />
        </Field>
        <Field label="Nomor WhatsApp" htmlFor="wa" error={err.wa}>
          <input
            id="wa"
            name="wa"
            type="tel"
            inputMode="tel"
            defaultValue={initial.customer_wa}
            placeholder="0812 3456 7890"
            className={inputClass}
          />
        </Field>
        <Field label="Tanggal kirim" htmlFor="date" error={err.date}>
          <input
            id="date"
            name="date"
            type="date"
            defaultValue={initial.delivery_date}
            className={inputClass}
          />
        </Field>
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
                className={`has-focus-visible:outline-accent flex h-12 cursor-pointer items-center justify-center rounded-md border-2 font-semibold has-focus-visible:outline-2 ${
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
              htmlFor="address"
              error={err.address}
            >
              <textarea
                id="address"
                name="address"
                rows={3}
                defaultValue={initial.address}
                className={`${inputClass} h-auto py-3`}
              />
            </Field>
            <Field label="Patokan" htmlFor="address_note">
              <input
                id="address_note"
                name="address_note"
                defaultValue={initial.address_note}
                className={inputClass}
              />
            </Field>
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
            <MoneyInput id="discount" value={discount} onChange={setDiscount} />
          </Field>
        </div>
        <dl className="bg-field space-y-1 rounded-md p-4 tabular-nums">
          <div className="flex justify-between">
            <dt className="text-ink-soft">Subtotal</dt>
            <dd>{formatRupiah(totals.subtotal)}</dd>
          </div>
          <div className="flex justify-between text-lg font-extrabold">
            <dt>Total</dt>
            <dd className="text-2xl leading-none [font-stretch:75%]">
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

      <div className="border-line bg-ground sticky bottom-0 -mx-4 flex gap-2 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Link
          href={cancelHref}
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

function MoneyInput({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const digits = value.replace(/\D/g, "");
  return (
    <div className="relative">
      <span
        aria-hidden
        className="text-ink-soft pointer-events-none absolute inset-y-0 left-3 flex items-center"
      >
        Rp
      </span>
      <input
        id={id}
        name={id}
        inputMode="numeric"
        value={digits ? Number(digits).toLocaleString("id-ID") : ""}
        onChange={(e) => onChange(e.target.value)}
        placeholder="0"
        className={`${inputClass} pl-10 tabular-nums`}
      />
    </div>
  );
}

function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block font-semibold">
        {label}
      </label>
      {children}
      {error && (
        <p className="text-danger mt-1.5 text-sm font-semibold">{error}</p>
      )}
    </div>
  );
}

const sectionTitle = "text-xl font-extrabold uppercase [font-stretch:75%]";
const inputClass =
  "block h-12 w-full rounded-md border-2 border-line bg-ground px-3 text-base text-ink focus:border-accent focus:outline-none";
