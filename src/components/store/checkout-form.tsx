"use client";

import Link from "next/link";
import {
  startTransition,
  useActionState,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  LoaderCircle,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBasket,
} from "lucide-react";
import { StoreEmpty } from "@/components/store/store-empty";
import {
  placeOrder,
  type CheckoutState,
} from "@/app/[slug]/[poId]/pesan/actions";
import {
  capItem,
  dropAddon,
  itemQty,
  orderItems,
  resolveLines,
} from "@/lib/cart/lines";
import { RequiredMark } from "@/components/required-mark";
import { setQty, updateCart, useCart, usePrunedCart } from "@/lib/cart/store";
import { lineName, unitPrice } from "@/lib/domain/addons";
import { maxSelectable } from "@/lib/domain/quota";
import { dateParts, formatRupiah, formatShortDate } from "@/lib/domain/format";
import { LocationPicker } from "@/components/location-picker";
import { parsePoint, type Point } from "@/lib/domain/location";
import { askOwnerMessage, waLink } from "@/lib/domain/whatsapp";
import type { MenuItem } from "@/lib/storefront";

type Props = {
  slug: string;
  poId: string;
  poTitle: string;
  open: boolean;
  /** Tanggal antar/ambil yang masih bisa dipilih. Satu tanggal: tidak perlu memilih. */
  dates: string[];
  items: MenuItem[];
  store: { name: string; wa_number: string };
  allowPickup: boolean;
  allowDelivery: boolean;
  /** Ongkir PO untuk pesanan diantar: flat (0 = gratis) atau ditentukan owner kemudian. */
  shipping: { mode: "flat" | "dinamis"; fee: number };
  pickup: {
    address: string | null;
    mapsUrl: string | null;
    /** Titik toko: pusat awal peta pemesan. */
    point: Point | null;
    timeNote: string | null;
  };
  backHref: string;
};

type SavedCustomer = {
  name?: string;
  wa?: string;
  address?: string;
  address_note?: string;
  address_lat?: number | string;
  address_lng?: number | string;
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
    open,
    dates,
    items,
    store,
    allowPickup,
    allowDelivery,
    shipping,
    pickup,
    backHref,
  } = props;
  const cart = useCart(poId);
  usePrunedCart(
    poId,
    items.map((i) => i.id),
  );
  const savedRaw = useSyncExternalStore(
    noopSubscribe,
    readSavedCustomer,
    () => "",
  );
  const saved: SavedCustomer = savedRaw ? safeParse(savedRaw) : {};

  const lines = resolveLines(cart, items).map((l) => ({
    ...l,
    unit: unitPrice({ price: l.item.price, addons: l.addons }),
  }));
  const subtotal = lines.reduce((sum, l) => sum + l.qty * l.unit, 0);
  // Ongkir hanya diketahui di sini bila PO memakai ongkir flat; dinamis diisi owner kemudian.
  const flat = shipping.mode === "flat";
  const shippingText = shipping.fee > 0 ? formatRupiah(shipping.fee) : "Gratis";

  const onlyOption =
    allowPickup && !allowDelivery
      ? "pickup"
      : !allowPickup && allowDelivery
        ? "delivery"
        : null;
  const [fulfillment, setFulfillment] = useState<"pickup" | "delivery" | null>(
    onlyOption,
  );
  const [date, setDate] = useState<string | null>(
    dates.length === 1 ? dates[0] : null,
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
        items: lines.map((l) => ({
          name: lineName(l.item.name, l.addons),
          qty: l.qty,
        })),
      }),
    );

  if (!open || dates.length === 0) {
    return (
      <Notice
        title="PO ini sudah ditutup"
        body="Pesanan baru tidak bisa dikirim lewat link ini lagi. Owner mungkin masih bisa menerima, coba tanyakan langsung."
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
      <StoreEmpty
        className="mt-4"
        icon={ShoppingBasket}
        title="Keranjang masih kosong"
        action={
          <Link href={backHref} className={primaryButton}>
            Pilih menu
          </Link>
        }
      >
        Pilih menu dulu, lalu kembali ke halaman ini.
      </StoreEmpty>
    );
  }

  // Kirim lewat onSubmit (bukan prop action) agar isian tidak dikosongkan React
  // ketika pesanan ditolak, mis. kuota habis.
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    idempotencyKey.current ??= crypto.randomUUID();
    form.set("idempotency_key", idempotencyKey.current);
    // Hanya baris yang tampil di ringkasan; baris dengan menu yang sudah tidak ada tidak dikirim.
    form.set(
      "items",
      JSON.stringify(
        orderItems(Object.fromEntries(lines.map((l) => [l.key, l.qty]))),
      ),
    );
    try {
      const remember: SavedCustomer = {
        name: String(form.get("name") ?? ""),
        wa: String(form.get("wa") ?? ""),
        address: String(form.get("address") ?? saved.address ?? ""),
        address_note: String(
          form.get("address_note") ?? saved.address_note ?? "",
        ),
        address_lat: String(form.get("address_lat") ?? saved.address_lat ?? ""),
        address_lng: String(form.get("address_lng") ?? saved.address_lng ?? ""),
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
        <ul className="divide-line divide-y">
          {lines.map((line) => {
            const room =
              maxSelectable(line.item.remaining) - itemQty(cart, line.item.id);
            return (
              <li key={line.key} className="flex items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{line.item.name}</span>
                  {line.addons.length > 0 && (
                    <span className="text-ink-soft block text-sm">
                      + {line.addons.map((a) => a.name).join(", ")}
                    </span>
                  )}
                  {line.missing > 0 && (
                    <span className="text-danger block text-sm font-medium">
                      Ada tambahan yang tidak tersedia lagi
                    </span>
                  )}
                  <span className="text-ink-soft block text-sm tabular-nums">
                    {formatRupiah(line.unit)} per porsi
                  </span>
                </span>
                <span className="t-btn-line t-stepper flex shrink-0 items-center">
                  <button
                    type="button"
                    aria-label={`Kurangi ${lineName(line.item.name, line.addons)}`}
                    onClick={() => setQty(poId, line.key, line.qty - 1)}
                    className="grid size-11 place-items-center"
                  >
                    <Minus aria-hidden className="size-4" />
                  </button>
                  <output
                    aria-live="polite"
                    className="min-w-6 text-center font-bold tabular-nums"
                  >
                    {line.qty}
                  </output>
                  <button
                    type="button"
                    aria-label={`Tambah ${lineName(line.item.name, line.addons)}`}
                    disabled={room <= 0}
                    onClick={() => setQty(poId, line.key, line.qty + 1)}
                    className="grid size-11 place-items-center disabled:opacity-35"
                  >
                    <Plus aria-hidden className="size-4" />
                  </button>
                </span>
                <span className="w-20 shrink-0 text-right tabular-nums">
                  {formatRupiah(line.unit * line.qty)}
                </span>
              </li>
            );
          })}
        </ul>
        {fulfillment === "delivery" ? (
          <dl className="border-line mt-3 space-y-1 border-t pt-3">
            <div className="flex items-baseline gap-3">
              <dt className="text-ink-soft flex-1">Subtotal</dt>
              <dd className="tabular-nums">{formatRupiah(subtotal)}</dd>
            </div>
            <div className="flex items-baseline gap-3">
              <dt className="text-ink-soft flex-1">Ongkir</dt>
              <dd className="tabular-nums">
                {flat ? shippingText : "Diinfokan via WA"}
              </dd>
            </div>
            <div className="flex items-baseline gap-3 pt-1">
              <dt className="flex-1 font-semibold">
                {flat ? "Total" : "Total sementara"}
              </dt>
              <dd className="t-price text-xl">
                {formatRupiah(subtotal + (flat ? shipping.fee : 0))}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="border-line mt-3 flex items-baseline gap-3 border-t pt-3">
            <span className="flex-1 font-semibold">Subtotal</span>
            <span className="t-price text-xl">{formatRupiah(subtotal)}</span>
          </p>
        )}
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
          onAdjust={() =>
            updateCart(poId, (current) =>
              (state.items ?? []).reduce(
                (next, short) =>
                  capItem(next, short.po_item_id, short.remaining),
                current,
              ),
            )
          }
          onDropAddons={() =>
            updateCart(poId, (current) =>
              (state.addons ?? []).reduce(
                (next, a) => dropAddon(next, a.po_item_id, a.addon_id),
                current,
              ),
            )
          }
        />
      )}

      <div className="space-y-5 px-4 pt-5">
        <Field label="Nama" required error={fieldError.name} htmlFor="name">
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
          required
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

        {dates.length > 1 ? (
          <fieldset>
            <legend className="mb-2 font-semibold">
              Tanggal antar/ambil
              <RequiredMark />
            </legend>
            {/* Satu baris yang bisa digeser; padding vertikal memberi ruang untuk garis fokus. */}
            <div className="-mx-1 flex snap-x [scrollbar-width:none] gap-2 overflow-x-auto px-1 py-1">
              {dates.map((d) => {
                const p = dateParts(d);
                return (
                  <label
                    key={d}
                    className="t-choice t-choice-box flex w-20 shrink-0 cursor-pointer snap-start flex-col items-center gap-0.5 px-3 py-3.5 leading-tight"
                  >
                    <input
                      type="radio"
                      name="delivery_date"
                      value={d}
                      checked={date === d}
                      onChange={() => setDate(d)}
                      aria-label={formatShortDate(d)}
                      className="sr-only"
                    />
                    <span className="text-xs font-medium">{p.weekday}</span>
                    <span className="text-2xl font-bold tabular-nums">
                      {p.day}
                    </span>
                    <span className="text-xs font-medium">{p.month}</span>
                  </label>
                );
              })}
            </div>
            {fieldError.delivery_date && (
              <p className="text-danger mt-1.5 text-sm font-medium">
                {fieldError.delivery_date}
              </p>
            )}
          </fieldset>
        ) : (
          <input type="hidden" name="delivery_date" value={dates[0]} />
        )}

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
          <div className="t-panel p-4">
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
              required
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
            <LocationPicker
              prefix="address"
              initial={parsePoint(saved.address_lat, saved.address_lng)}
              center={pickup.point}
              label="Titik lokasi (opsional)"
              hint="Supaya kurir langsung tahu tempatnya."
              classes={storePicker}
            />
            <p className="text-ink-soft text-sm">
              {flat
                ? shipping.fee > 0
                  ? `Ongkir ${shippingText}, sudah termasuk di total.`
                  : "Gratis ongkir untuk PO ini."
                : "Ongkir menyusul, dikonfirmasi owner lewat WhatsApp."}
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

      <div className="t-bar-plain sticky bottom-0 z-20 mt-6 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <button
          type="submit"
          disabled={pending}
          className="t-btn flex h-12 w-full items-center justify-center text-lg"
        >
          {pending ? (
            <span className="inline-flex items-center gap-2">
              <LoaderCircle
                aria-hidden
                className="size-5 motion-safe:animate-spin"
              />
              Mengirim pesanan…
            </span>
          ) : (
            <span className="inline-flex gap-3">
              <span>Pesan</span>
              <span>
                {formatRupiah(
                  subtotal +
                    (fulfillment === "delivery" && flat ? shipping.fee : 0),
                )}
              </span>
            </span>
          )}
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
  onDropAddons,
}: {
  state: Extract<CheckoutState, { status: "rejected" }>;
  backHref: string;
  askOwnerClosed: string;
  askOwnerQuota: string;
  onAdjust: () => void;
  onDropAddons: () => void;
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
    case "addon_unavailable": {
      const names = [...new Set((state.addons ?? []).map((a) => a.addon_name))];
      return (
        <Notice
          tone="danger"
          title={`Tambahan ${names.join(", ")} baru saja tidak tersedia`}
          body="Hapus tambahan itu dari pesanan, lalu tekan Pesan lagi. Menunya tetap ada di keranjang."
          actions={
            <button
              type="button"
              onClick={onDropAddons}
              className={secondaryButton}
            >
              Hapus tambahan itu
            </button>
          }
        />
      );
    }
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
      className={`mx-4 mt-4 p-4 ${tone === "danger" ? "t-panel-danger" : "t-panel"}`}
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
  required,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block font-semibold">
        {label}
        {required && <RequiredMark />}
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
  name = "fulfillment",
  value,
  label,
  checked,
  onChange,
}: {
  name?: string;
  value: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="t-choice flex h-12 cursor-pointer items-center justify-center">
      <input
        type="radio"
        name={name}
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

const storePicker = {
  primary: "t-btn inline-flex h-12 items-center justify-center gap-2 px-5",
  secondary:
    "t-btn-line inline-flex h-12 items-center justify-center gap-2 px-5",
  text: "inline-flex h-11 items-center px-3 text-sm font-semibold underline",
  sheet: "t-sheet",
  input: "t-input",
};
const inputClass = "t-input block h-12 w-full px-3 text-base";
const primaryButton =
  "t-btn inline-flex h-12 items-center justify-center gap-2 px-5";
const secondaryButton =
  "t-btn-line inline-flex h-12 items-center justify-center px-5";
