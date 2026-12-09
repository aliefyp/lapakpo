import Link from "next/link";
import { Calculator, ChevronRight, Download, Lock, Wallet } from "lucide-react";
import {
  EmptyState,
  Pill,
  ProBadge,
  card,
  secondaryButton,
} from "@/components/owner/ui";
import { formatRupiah, formatShortDate } from "@/lib/domain/format";
import { isPro } from "@/lib/domain/plan";
import { poReport, type PoReportMenu } from "@/lib/domain/po-report";
import type { PoProfit } from "@/lib/domain/profit";
import { getPoReportData, type QuotaLine } from "@/lib/owner";

const percentOf = (n: number) => `${Math.round(n * 100)}%`;
type Report = ReturnType<typeof poReport>;

const th = "py-2 pl-3 text-right font-medium first:pl-0 first:text-left";
const td = "py-2.5 pl-3 text-right first:pl-0 first:text-left";

/**
 * Tab Laporan halaman PO, satu alur dari atas ke bawah: untung berapa, uang mana yang belum masuk,
 * menu mana yang laku, lalu cara terima. Setiap angka punya kolom atau labelnya sendiri.
 */
export async function PoReport({
  owner,
  poId,
  menu,
  day,
  unpaidHref,
  shippingHref,
}: {
  owner: Parameters<typeof getPoReportData>[0];
  poId: string;
  menu: QuotaLine[];
  /** Tanggal antar/ambil yang sedang disaring; null = semua. */
  day: string | null;
  unpaidHref: string;
  shippingHref: string;
}) {
  const { orders, costs } = await getPoReportData(owner, poId);
  const r = poReport(
    day ? orders.filter((o) => o.delivery_date === day) : orders,
    menu,
    costs,
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <dl className="flex flex-wrap gap-x-8 gap-y-2">
          <Fact label="Pesanan">{r.orders}</Fact>
          <Fact label="Pelanggan">{r.customers}</Fact>
          <Fact label="Rata-rata pesanan">{formatRupiah(r.average)}</Fact>
          {r.cancelled > 0 && <Fact label="Batal">{r.cancelled}</Fact>}
        </dl>
        <Export
          href={`/dashboard/po/${poId}/ekspor`}
          pro={isPro(owner.store)}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <ProfitCard p={r.profit} omzet={r.omzet} shipping={r.shipping} />
        <Payments r={r} unpaidHref={unpaidHref} />
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-2 lg:[&>*:only-child]:col-span-2">
        <Fulfillment r={r} shippingHref={shippingHref} />
        {!day && r.days.length > 1 && <Days days={r.days} />}
      </div>

      {/* Bagian yang panjangnya bergantung jumlah menu dan add-on ada di paling bawah. */}
      <MenuSales rows={r.menus} showQuota={!day} />
      {r.addons.length > 0 && <Addons addons={r.addons} />}
    </div>
  );
}

function Fact({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="text-ink-soft text-[0.8125rem]">{label}</dt>
      <dd className="text-lg font-bold tabular-nums">{children}</dd>
    </div>
  );
}

function Export({ href, pro }: { href: string; pro: boolean }) {
  return (
    <section aria-label="Unduh Excel" className="flex items-center gap-2">
      <ProBadge />
      {pro ? (
        <a href={href} download className={secondaryButton}>
          <Download aria-hidden className="size-4" />
          Unduh Excel
        </a>
      ) : (
        <span className="text-ink-soft inline-flex h-11 items-center gap-1.5 text-sm font-medium">
          <Lock aria-hidden className="size-4" />
          Unduh Excel di paket PRO
        </span>
      )}
    </section>
  );
}

function Payments({ r, unpaidHref }: { r: Report; unpaidHref: string }) {
  const rows = [
    ["Lunas", r.payments.lunas, r.paymentValue.lunas],
    ["DP", r.payments.dp, r.paymentValue.dp],
    ["Belum bayar", r.payments.belum_bayar, r.paymentValue.belum_bayar],
  ] as const;
  return (
    <section
      aria-labelledby="bayar"
      className={`${card} flex flex-col p-4 sm:p-5`}
    >
      <h2 id="bayar" className="text-sm font-semibold">
        Pembayaran
      </h2>
      <dl className="mt-3 grid grid-cols-2 gap-4">
        <div>
          <dt className="text-ink-soft text-[0.8125rem]">Sudah dibayar</dt>
          <dd className="text-xl font-bold tabular-nums">
            {formatRupiah(r.paid)}
          </dd>
        </div>
        <div className="text-right">
          <dt className="text-ink-soft text-[0.8125rem]">Sisa tagihan</dt>
          <dd
            className={`text-xl font-bold tabular-nums ${r.due > 0 ? "text-danger" : ""}`}
          >
            {formatRupiah(r.due)}
          </dd>
        </div>
      </dl>
      <div
        aria-hidden
        className="bg-active mt-2 h-2 overflow-hidden rounded-full"
      >
        <div
          className="bg-ink h-full rounded-full"
          style={{ width: percentOf(r.omzet ? r.paid / r.omzet : 0) }}
        />
      </div>
      <table className="mt-3 w-full text-sm tabular-nums">
        <thead className="text-ink-soft border-rule border-b text-xs">
          <tr>
            <th scope="col" className={th}>
              Status
            </th>
            <th scope="col" className={th}>
              Pesanan
            </th>
            <th scope="col" className={th}>
              Nilai pesanan
            </th>
          </tr>
        </thead>
        <tbody className="divide-rule divide-y">
          {rows.map(([label, n, value]) => (
            <tr key={label}>
              <th scope="row" className={`${td} font-normal`}>
                {label}
              </th>
              <td className={td}>{n}</td>
              <td className={td}>{formatRupiah(value)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {r.due > 0 && (
        <div className="mt-auto pt-3">
          <Link href={unpaidHref} className={`${secondaryButton} w-full`}>
            Lihat yang belum lunas
            <ChevronRight aria-hidden className="size-4" />
          </Link>
        </div>
      )}
    </section>
  );
}

function QuotaMeter({ qty, quota }: { qty: number; quota: number | null }) {
  if (quota === null)
    return <span className="text-ink-soft text-[0.8125rem]">Tanpa kuota</span>;
  return (
    <span className="flex items-center gap-2">
      <span
        aria-hidden
        className="bg-active h-1.5 w-20 shrink-0 overflow-hidden rounded-full"
      >
        <span
          className={`block h-full rounded-full ${qty >= quota ? "bg-danger" : "bg-ink"}`}
          style={{ width: percentOf(Math.min(qty / quota, 1)) }}
        />
      </span>
      <span className="text-ink-soft text-[0.8125rem] whitespace-nowrap">
        {qty >= quota ? "Habis" : `Sisa ${quota - qty} dari ${quota}`}
      </span>
    </span>
  );
}

/** Penjualan per menu: tabel di layar lebar, pasangan label dan nilai di HP. */
function MenuSales({
  rows,
  showQuota,
}: {
  rows: PoReportMenu[];
  showQuota: boolean;
}) {
  const money = (n: number | null) => (n === null ? "–" : formatRupiah(n));
  const pct = (n: number | null) => (n === null ? "–" : percentOf(n));
  const sold = rows.filter((m) => m.qty > 0);
  const total = {
    qty: sold.reduce((s, m) => s + m.qty, 0),
    revenue: sold.reduce((s, m) => s + m.revenue, 0),
    profit: sold.every((m) => m.profit !== null)
      ? sold.reduce((s, m) => s + (m.profit ?? 0), 0)
      : null,
  };
  const missing = sold.some((m) => m.profit === null);
  return (
    <section aria-labelledby="per-menu" className={`${card} p-4 sm:p-5`}>
      <h2 id="per-menu" className="text-sm font-semibold">
        Penjualan per menu
      </h2>
      <table className="mt-3 hidden w-full text-sm tabular-nums md:table">
        <thead className="text-ink-soft border-rule border-b text-xs">
          <tr>
            <th scope="col" className={th}>
              Menu
            </th>
            <th scope="col" className={th}>
              Terjual
            </th>
            {showQuota && (
              <th scope="col" className={`${th} !text-left`}>
                Kuota
              </th>
            )}
            <th scope="col" className={th}>
              Omzet
            </th>
            <th scope="col" className={th}>
              Laba
            </th>
            <th scope="col" className={th}>
              Margin
            </th>
          </tr>
        </thead>
        <tbody className="divide-rule divide-y">
          {rows.map((m) => (
            <tr key={m.name}>
              <th scope="row" className={`${td} font-semibold`}>
                {m.name}
              </th>
              <td className={td}>{m.qty}</td>
              {showQuota && (
                <td className={`${td} !text-left`}>
                  <QuotaMeter qty={m.qty} quota={m.quota} />
                </td>
              )}
              <td className={td}>{formatRupiah(m.revenue)}</td>
              <td className={td}>{money(m.profit)}</td>
              <td className={td}>{pct(m.margin)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="border-ink border-t font-semibold">
          <tr>
            <th scope="row" className={td}>
              Total
            </th>
            <td className={td}>{total.qty}</td>
            {showQuota && <td />}
            <td className={td}>{formatRupiah(total.revenue)}</td>
            <td className={td}>{money(total.profit)}</td>
            <td className={td}>
              {pct(
                total.profit === null || !total.revenue
                  ? null
                  : total.profit / total.revenue,
              )}
            </td>
          </tr>
        </tfoot>
      </table>
      <ul className="divide-rule mt-1 divide-y md:hidden">
        {rows.map((m) => (
          <li key={m.name} className="py-3">
            <p className="text-sm font-semibold">{m.name}</p>
            {showQuota && m.quota !== null && (
              <div className="mt-1.5">
                <QuotaMeter qty={m.qty} quota={m.quota} />
              </div>
            )}
            <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm tabular-nums">
              {[
                ["Terjual", String(m.qty)],
                ["Omzet", formatRupiah(m.revenue)],
                ["Laba", money(m.profit)],
                ["Margin", pct(m.margin)],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-ink-soft text-xs">{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      <p className="text-ink-soft mt-3 text-xs">
        Omzet menu tanpa ongkir dan sebelum diskon.
        {missing && " Laba kosong (–) berarti modalnya belum diisi."}
      </p>
    </section>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-between gap-3 py-2">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}

function Fulfillment({ r, shippingHref }: { r: Report; shippingHref: string }) {
  return (
    <section aria-labelledby="terima" className={`${card} p-4 sm:p-5`}>
      <h2 id="terima" className="text-sm font-semibold">
        Antar &amp; ambil
      </h2>
      <dl className="divide-rule mt-2 divide-y text-sm tabular-nums">
        <Row label="Pesanan diantar">{r.fulfillment.delivery}</Row>
        <Row label="Pesanan diambil">{r.fulfillment.pickup}</Row>
        <Row label="Ongkir terkumpul">{formatRupiah(r.shipping)}</Row>
      </dl>
      {r.missingShipping > 0 && (
        <Link
          href={shippingHref}
          className="bg-pill-warning text-pill-warning-ink mt-2 flex min-h-11 items-center justify-between gap-2 rounded-xl px-3 text-[0.8125rem] font-medium"
        >
          {r.missingShipping} pesanan antar belum diisi ongkirnya
          <ChevronRight aria-hidden className="size-4 shrink-0" />
        </Link>
      )}
    </section>
  );
}

/** Tabel kecil tiga kolom: nama, jumlah, rupiah. */
function SmallTable({
  id,
  title,
  head,
  rows,
}: {
  id: string;
  title: string;
  head: [string, string, string];
  rows: [string, number, number][];
}) {
  return (
    <section aria-labelledby={id} className={`${card} p-4 sm:p-5`}>
      <h2 id={id} className="text-sm font-semibold">
        {title}
      </h2>
      <table className="mt-2 w-full text-sm tabular-nums">
        <thead className="text-ink-soft border-rule border-b text-xs">
          <tr>
            {head.map((h) => (
              <th key={h} scope="col" className={th}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-rule divide-y">
          {rows.map(([name, count, amount]) => (
            <tr key={name}>
              <th scope="row" className={`${td} font-normal`}>
                {name}
              </th>
              <td className={td}>{count}</td>
              <td className={td}>{formatRupiah(amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

const Days = ({ days }: { days: Report["days"] }) => (
  <SmallTable
    id="per-tanggal"
    title="Per tanggal antar/ambil"
    head={["Tanggal", "Pesanan", "Omzet"]}
    rows={days.map((d) => [formatShortDate(d.date), d.orders, d.omzet])}
  />
);

const Addons = ({ addons }: { addons: Report["addons"] }) => (
  <SmallTable
    id="addon"
    title="Add-on"
    head={["Add-on", "Porsi", "Omzet"]}
    rows={addons.map((a) => [a.name, a.qty, a.revenue])}
  />
);

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Laba kotor PO (docs/hpp.md). Tidak ikut ke teks rekap WhatsApp, yang sering diteruskan ke tim
 * dapur. Baris tanpa HPP tidak dihitung sebagai modal 0; labanya ditandai sementara.
 */
function ProfitCard({
  p,
  omzet,
  shipping,
}: {
  p: PoProfit;
  omzet: number;
  shipping: number;
}) {
  const missing = [
    ...p.missingProducts.map((m) => ({
      ...m,
      href: UUID.test(m.id) ? `/dashboard/menu/${m.id}` : null,
    })),
    ...p.missingAddons.map((m) => ({
      ...m,
      href: UUID.test(m.id) ? `/dashboard/menu/addon/${m.id}` : null,
    })),
  ];
  const percent =
    p.margin === null
      ? null
      : new Intl.NumberFormat("id-ID", {
          style: "percent",
          maximumFractionDigits: 0,
        }).format(p.margin);

  return (
    <section aria-labelledby="laba" className={`${card} p-4 sm:p-5`}>
      <div className="flex items-center gap-2">
        <h2 id="laba" className="flex-1 text-sm font-semibold">
          Laba kotor
        </h2>
        {p.orders > 0 && !p.noCost && !p.complete && (
          <Pill tone="warning">Sementara</Pill>
        )}
      </div>

      {p.orders === 0 ? (
        <EmptyState
          plain
          level={3}
          tone={1}
          icon={Wallet}
          title="Belum ada pesanan"
        >
          Laba muncul begitu pesanan masuk.
        </EmptyState>
      ) : p.noCost ? (
        <EmptyState
          plain
          level={3}
          tone={1}
          icon={Calculator}
          title="Modal per porsi belum diisi"
          action={
            <Link href="/dashboard/menu" className={secondaryButton}>
              Isi modal di Menu
              <ChevronRight aria-hidden className="size-4" />
            </Link>
          }
        >
          Isi modal (HPP) tiap menu untuk melihat laba PO ini.
        </EmptyState>
      ) : (
        <>
          {/* Disusun seperti nota: dari omzet sampai laba, supaya selisihnya tidak perlu ditebak. */}
          <dl className="divide-rule mt-2 divide-y text-sm tabular-nums">
            <Row label="Omzet">{formatRupiah(omzet)}</Row>
            <Row label="Ongkir, diteruskan ke kurir">
              −{formatRupiah(shipping)}
            </Row>
            <Row label="Modal (HPP)">−{formatRupiah(p.cost)}</Row>
          </dl>
          <div className="border-ink flex items-end justify-between gap-3 border-t pt-3">
            <p className="text-sm font-semibold">
              Laba
              {percent !== null && (
                <span className="text-ink-soft block text-xs font-normal">
                  Margin {percent}
                </span>
              )}
            </p>
            <p
              className={`text-[1.75rem] leading-none font-bold tracking-[-0.02em] tabular-nums ${p.profit < 0 ? "text-danger" : ""}`}
            >
              <span className="text-ink-soft mr-1 text-lg font-semibold">
                {p.profit < 0 ? "−Rp" : "Rp"}
              </span>
              {formatRupiah(Math.abs(p.profit)).replace(/^Rp\s?/, "")}
            </p>
          </div>
        </>
      )}

      {p.orders > 0 && !p.noCost && missing.length > 0 && (
        <div className="bg-pill-warning text-pill-warning-ink mt-3 rounded-xl p-3 text-[0.8125rem]">
          <p className="font-medium">
            Modal belum diisi, jadi belum ikut dihitung:
          </p>
          <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
            {missing.map((m) =>
              m.href ? (
                <li key={m.id}>
                  <Link
                    href={m.href}
                    className="font-semibold underline underline-offset-2"
                  >
                    {m.name}
                  </Link>
                </li>
              ) : (
                <li key={m.id} className="font-semibold">
                  {m.name}
                </li>
              ),
            )}
          </ul>
        </div>
      )}

      {p.orders > 0 && (
        <p className="text-ink-soft mt-3 text-xs">
          Pesanan batal tidak dihitung. Hanya terlihat oleh Anda.
        </p>
      )}
    </section>
  );
}
