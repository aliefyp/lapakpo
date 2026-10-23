"use client";

import Link from "next/link";
import {
  startTransition,
  useActionState,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { MapPin, MessageCircle } from "lucide-react";
import {
  placeOrder,
  type CheckoutState,
} from "@/app/[slug]/[poId]/pesan/actions";
import { setQty, useCart } from "@/lib/cart/store";
import { formatRupiah } from "@/lib/domain/format";
import { askOwnerMessage, waLink } from "@/lib/domain/whatsapp";
import type { MenuItem } from "@/lib/storefront";

type Props = {
  slug: string;
  poId: string;
  poTitle: string;
  date: string | null;
  items: MenuItem[];
  store: { name: string; wa_number: string };
  allowPickup: boolean;
  allowDelivery: boolean;
  pickup: {
    address: string | null;
    mapsUrl: string | null;
    timeNote: string | null;
  };
  backHref: string;
};

type SavedCustomer = {
  name?: string;
  wa?: string;
  address?: string;
  address_note?: string;
};

const CUSTOMER_KEY = "larisin:pemesan";

function readSavedCustomer(): string {
  try {
    return window.localStorage.getItem(CUSTOMER_KEY) ?? "";
  } catch {
    return "";
  }
}

const noopSubscribe = () => () => {};

export function CheckoutForm(props: Props) {
  const {
    slug,
    poId,
    poTitle,
    date,
    items,
    store,
    allowPickup,
    allowDelivery,
    pickup,
    backHref,
  } = props;
  const cart = useCart(poId);
  const savedRaw = useSyncExternalStore(
    noopSubscribe,
    readSavedCustomer,
    () => "",
  );
  const saved: SavedCustomer = savedRaw ? safeParse(savedRaw) : {};

  const lines = items
    .filter((i) => (cart[i.id] ?? 0) > 0)
    .map((item) => ({ item, qty: cart[item.id] }));
  const subtotal = lines.reduce((sum, l) => sum + l.qty * l.item.price, 0);

  const onlyOption =
    allowPickup && !allowDelivery
      ? "pickup"
      : !allowPickup && allowDelivery
        ? "delivery"
        : null;
  const [fulfillment, setFulfillment] = useState<"pickup" | "delivery" | null>(
    onlyOption,
  );
  const idempotencyKey = useRef<string | null>(null);
  const [edited, setEdited] = useState<Set<string>>(() => new Set());

  const [state, formAction, pending] = useActionState(
    placeOrder.bind(null, { slug, poId }),
    {
      status: "idle",
    } as CheckoutState,
  );

  const askOwner = (reason: "po_closed" | "quota_exceeded") =>
    waLink(
      store.wa_number,
      askOwnerMessage({
        storeName: store.name,
        poTitle,
        reason,
        deliveryDate: date,
        items: lines.map((l) => ({ name: l.item.name, qty: l.qty })),
      }),
    );

  if (!date) {
    return (
      <Notice
        title="Tanggal kirim ini sudah tidak tersedia"
        body="PO mungkin sudah tutup atau tanggalnya sudah penuh. Pilih tanggal lain, atau tanya owner apakah masih bisa."
        actions={
          <>
            <Link href={backHref} className={secondaryButton}>
              Kembali ke menu
            </Link>
            <a href={askOwner("po_closed")} className={primaryButton}>
              <MessageCircle aria-hidden className="size-5" />
              Tanya owner via WhatsApp
            </a>
          </>
        }
      />
    );
  }

  if (lines.length === 0) {
    return (
      <Notice
        title="Keranjang masih kosong"
        body="Pilih menu dulu, lalu kembali ke halaman ini."
        actions={
          <Link href={backHref} className={primaryButton}>
            Pilih menu
          </Link>
        }
      />
    );
  }

  // Kirim lewat onSubmit (bukan prop action) agar isian tidak dikosongkan React
  // ketika pesanan ditolak, mis. kuota habis.
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    idempotencyKey.current ??= crypto.randomUUID();
    form.set("idempotency_key", idempotencyKey.current);
    form.set("items", JSON.stringify(cart));
    form.set("date", date);
    try {
      const remember: SavedCustomer = {
        name: String(form.get("name") ?? ""),
        wa: String(form.get("wa") ?? ""),
        address: String(form.get("address") ?? saved.address ?? ""),
        address_note: String(
          form.get("address_note") ?? saved.address_note ?? "",
        ),
      };
      window.localStorage.setItem(CUSTOMER_KEY, JSON.stringify(remember));
    } catch {}
    setEdited(new Set());
    startTransition(() => formAction(form));
  };

  const allErrors = state.status === "invalid" ? state.fields : {};
  const fieldError = Object.fromEntries(
    Object.entries(allErrors).filter(([field]) => !edited.has(field)),
  ) as typeof allErrors;

  return (
    <form
      onSubmit={submit}
      onChange={(event) => {
        const name = (event.target as unknown as HTMLInputElement).name;
        if (name && !edited.has(name)) setEdited(new Set(edited).add(name));
      }}
      key={savedRaw ? "saved" : "fresh"}
      className="flex flex-1 flex-col"
      noValidate
    >
      <section
        aria-labelledby="ringkasan"
        className="border-line mx-4 border-y py-4"
      >
        <h2 id="ringkasan" className="sr-only">
          Ringkasan pesanan
        </h2>
        <ul className="space-y-1.5">
          {lines.map(({ item, qty }) => (
            <li key={item.id} className="flex gap-3">
              <span className="min-w-0 flex-1">
                {item.name} <span className="text-ink-soft">× {qty}</span>
              </span>
              <span className="tabular-nums">
                {formatRupiah(item.price * qty)}
              </span>
            </li>
          ))}
        </ul>
        <p className="border-line mt-3 flex items-baseline gap-3 border-t pt-3">
          <span className="flex-1 font-semibold">Subtotal</span>
          <span className="text-xl font-extrabold [font-stretch:87.5%] tabular-nums">
            {formatRupiah(subtotal)}
          </span>
        </p>
        <Link
          href={backHref}
          className="text-accent mt-1 inline-block text-sm font-semibold underline"
        >
          Ubah pesanan
        </Link>
      </section>

      {state.status === "rejected" && (
        <RejectedNotice
          state={state}
          backHref={backHref}
          askOwnerClosed={askOwner("po_closed")}
          askOwnerQuota={askOwner("quota_exceeded")}
          onAdjust={() => {
            for (const short of state.items ?? [])
              setQty(poId, short.po_item_id, short.remaining);
          }}
        />
      )}

      <div className="space-y-5 px-4 pt-5">
        <Field label="Nama" error={fieldError.name} htmlFor="name">
          <input
            id="name"
            name="name"
            autoComplete="name"
            defaultValue={saved.name}
            required
            maxLength={80}
            aria-invalid={!!fieldError.name}
            aria-describedby={fieldError.name ? "name-error" : undefined}
            className={inputClass}
          />
        </Field>

        <Field
          label="Nomor WhatsApp"
          error={fieldError.wa}
          htmlFor="wa"
          hint="Owner akan menghubungi lewat nomor ini."
        >
          <input
            id="wa"
            name="wa"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0812 3456 7890"
            defaultValue={saved.wa}
            required
            aria-invalid={!!fieldError.wa}
            aria-describedby={fieldError.wa ? "wa-error" : "wa-hint"}
            className={inputClass}
          />
        </Field>

        <fieldset>
          <legend className="mb-2 font-semibold">Cara terima</legend>
          <div className="grid grid-cols-2 gap-2">
            {allowPickup && (
              <Choice
                value="pickup"
                label="Ambil sendiri"
                checked={fulfillment === "pickup"}
                onChange={() => setFulfillment("pickup")}
              />
            )}
            {allowDelivery && (
              <Choice
                value="delivery"
                label="Diantar"
                checked={fulfillment === "delivery"}
                onChange={() => setFulfillment("delivery")}
              />
            )}
          </div>
          {fieldError.fulfillment && (
            <p className="text-danger mt-1.5 text-sm font-medium">
              {fieldError.fulfillment}
            </p>
          )}
        </fieldset>

        {fulfillment === "pickup" && (
          <div className="bg-field rounded-md p-4">
            <p className="font-semibold">Alamat pengambilan</p>
            <p className="mt-1">
              {pickup.address ?? "Alamat akan dikirim owner lewat WhatsApp."}
            </p>
            {pickup.timeNote && (
              <p className="text-ink-soft mt-1">{pickup.timeNote}</p>
            )}
            {pickup.mapsUrl && (
              <a
                href={pickup.mapsUrl}
                target="_blank"
                rel="noopener"
                className="text-accent mt-2 inline-flex items-center gap-1.5 font-semibold underline"
              >
                <MapPin aria-hidden className="size-4" />
                Buka di Google Maps
              </a>
            )}
          </div>
        )}

        {fulfillment === "delivery" && (
          <>
            <Field
              label="Alamat pengantaran"
              error={fieldError.address}
              htmlFor="address"
            >
              <textarea
                id="address"
                name="address"
                autoComplete="street-address"
                defaultValue={saved.address}
                rows={3}
                required
                aria-invalid={!!fieldError.address}
                aria-describedby={
                  fieldError.address ? "address-error" : undefined
                }
                className={`${inputClass} h-auto py-3`}
              />
            </Field>
            <Field label="Patokan (opsional)" htmlFor="address_note">
              <input
                id="address_note"
                name="address_note"
                placeholder="Mis. pagar hijau, sebelah masjid"
                defaultValue={saved.address_note}
                className={inputClass}
              />
            </Field>
            <p className="text-ink-soft text-sm">
              Ongkir menyusul, dikonfirmasi owner lewat WhatsApp.
            </p>
          </>
        )}

        <Field label="Jam ambil / antar (opsional)" htmlFor="time_note">
          <input
            id="time_note"
            name="time_note"
            placeholder="Mis. sore setelah jam 3"
            className={inputClass}
          />
        </Field>

        <Field label="Catatan (opsional)" htmlFor="notes">
          <textarea
            id="notes"
            name="notes"
            rows={2}
            className={`${inputClass} h-auto py-3`}
          />
        </Field>

        {/* Jebakan bot: disembunyikan dari manusia dan pembaca layar. */}
        <div
          aria-hidden
          className="absolute -left-[9999px] h-px w-px overflow-hidden"
        >
          <label>
            Website
            <input name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
      </div>

      <div className="border-line bg-ground sticky bottom-0 z-20 mt-6 border-t px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="submit"
          disabled={pending}
          className="bg-accent text-accent-ink flex h-12 w-full items-center justify-center rounded-md text-lg font-bold disabled:opacity-70"
        >
          {pending ? "Mengirim pesanan…" : `Pesan · ${formatRupiah(subtotal)}`}
        </button>
      </div>
    </form>
  );
}

function RejectedNotice({
  state,
  backHref,
  askOwnerClosed,
  askOwnerQuota,
  onAdjust,
}: {
  state: Extract<CheckoutState, { status: "rejected" }>;
  backHref: string;
  askOwnerClosed: string;
  askOwnerQuota: string;
  onAdjust: () => void;
}) {
  const ask = (href: string) => (
    <a href={href} className={primaryButton}>
      <MessageCircle aria-hidden className="size-5" />
      Tanya owner via WhatsApp
    </a>
  );
  switch (state.error) {
    case "po_closed":
      return (
        <Notice
          tone="danger"
          title="PO ini sudah ditutup"
          body="Pesanan belum terkirim. Owner mungkin masih bisa menerima, coba tanyakan langsung."
          actions={ask(askOwnerClosed)}
        />
      );
    case "quota_exceeded":
      return (
        <Notice
          tone="danger"
          title="Sebagian menu sudah tidak cukup"
          body={
            <ul className="mt-1 list-disc pl-5">
              {state.items?.map((i) => (
                <li key={i.po_item_id}>
                  {i.product_name}:{" "}
                  {i.remaining === 0 ? "habis" : `sisa ${i.remaining}`}
                </li>
              ))}
            </ul>
          }
          actions={
            <>
              <button
                type="button"
                onClick={onAdjust}
                className={secondaryButton}
              >
                Sesuaikan ke sisa kuota
              </button>
              {ask(askOwnerQuota)}
            </>
          }
        />
      );
    case "invalid_date":
      return (
        <Notice
          tone="danger"
          title="Tanggal kirim ini sudah tidak tersedia"
          body="Pilih tanggal lain di halaman menu."
          actions={
            <Link href={backHref} className={secondaryButton}>
              Pilih tanggal lain
            </Link>
          }
        />
      );
    case "rate_limited":
      return (
        <Notice
          tone="danger"
          title="Terlalu banyak pesanan dalam waktu singkat"
          body="Tunggu beberapa menit lalu coba lagi, atau chat owner langsung."
          actions={ask(askOwnerClosed)}
        />
      );
    case "invalid_items":
    case "po_not_found":
      return (
        <Notice
          tone="danger"
          title="Menu di keranjang sudah berubah"
          body="Kembali ke menu untuk memilih ulang."
          actions={
            <Link href={backHref} className={secondaryButton}>
              Kembali ke menu
            </Link>
          }
        />
      );
    default:
      return (
        <Notice
          tone="danger"
          title="Pesanan belum terkirim"
          body="Ada gangguan sebentar. Periksa sinyal lalu tekan Pesan lagi; pesanan tidak akan tercatat dobel."
        />
      );
  }
}

function Notice({
  title,
  body,
  actions,
  tone = "neutral",
}: {
  title: string;
  body: React.ReactNode;
  actions?: React.ReactNode;
  tone?: "neutral" | "danger";
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : undefined}
      className={`mx-4 mt-4 rounded-md p-4 ${tone === "danger" ? "border-danger bg-ground border-2" : "bg-field"}`}
    >
      <p
        className={`text-lg font-bold ${tone === "danger" ? "text-danger" : ""}`}
      >
        {title}
      </p>
      <div className="mt-1">{body}</div>
      {actions && <div className="mt-4 flex flex-col gap-2">{actions}</div>}
    </div>
  );
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block font-semibold">
        {label}
      </label>
      {children}
      {error ? (
        <p
          id={`${htmlFor}-error`}
          className="text-danger mt-1.5 text-sm font-medium"
        >
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${htmlFor}-hint`} className="text-ink-soft mt-1.5 text-sm">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

function Choice({
  value,
  label,
  checked,
  onChange,
}: {
  value: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label
      className={`has-focus-visible:outline-accent flex h-12 cursor-pointer items-center justify-center rounded-md border-2 font-semibold has-focus-visible:outline-2 ${
        checked
          ? "border-accent bg-accent text-accent-ink"
          : "border-line bg-ground"
      }`}
    >
      <input
        type="radio"
        name="fulfillment"
        value={value}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      {label}
    </label>
  );
}

function safeParse(raw: string): SavedCustomer {
  try {
    return JSON.parse(raw) as SavedCustomer;
  } catch {
    return {};
  }
}

const inputClass =
  "block h-12 w-full rounded-md border-2 border-line bg-ground px-3 text-base text-ink placeholder:text-ink-soft/70 focus:border-accent focus:outline-none aria-invalid:border-danger";
const primaryButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-md bg-accent px-5 font-bold text-accent-ink";
const secondaryButton =
  "inline-flex h-12 items-center justify-center rounded-md border-2 border-accent px-5 font-bold text-accent";
