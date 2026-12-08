import Link from "next/link";
import { Calculator, ChevronRight, Wallet } from "lucide-react";
import { ExportCard } from "@/components/owner/export-card";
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

/** Tab Laporan halaman PO: uang, pembayaran, penerimaan, penjualan per menu, laba, dan ekspor. */
export async function PoReport({
  owner,
  poId,
  menu,
  day,
  unpaidHref,
}: {
  owner: Parameters<typeof getPoReportData>[0];
  poId: string;
  menu: QuotaLine[];
  /** Tanggal antar/ambil yang sedang disaring; null = semua. */
  day: string | null;
  unpaidHref: string;
}) {
  const { orders, costs } = await getPoReportData(owner, poId);
  const r = poReport(
    day ? orders.filter((o) => o.delivery_date === day) : orders,
    menu,
    costs,
  );
  const pro = isPro(owner.store);

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Ringkasan PO">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Omzet" value={formatRupiah(r.omzet)} />
          <Stat label="Pesanan" value={String(r.orders)} />
          <Stat label="Pelanggan" value={String(r.customers)} />
          <Stat label="Rata-rata pesanan" value={formatRupiah(r.average)} />
        </div>
        <p className="text-ink-soft mt-2 text-xs">
          Omzet termasuk ongkir.{" "}
          {r.cancelled > 0
            ? `${r.cancelled} pesanan batal tidak dihitung.`
            : "Pesanan batal tidak dihitung."}
        </p>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="flex min-w-0 flex-col gap-6">
          <MenuTable
            rows={r.menus}
            pro={pro}
            showQuota={!day}
            addons={r.addons}
          />

          <div className="grid items-start gap-6 sm:grid-cols-2">
            <section aria-labelledby="bayar" className={`${card} p-4`}>
              <h2 id="bayar" className="text-sm font-semibold">
                Pembayaran
              </h2>
              <dl className="divide-rule mt-2 divide-y text-sm tabular-nums">
                <Row label="Sudah dibayar">{formatRupiah(r.paid)}</Row>
                <Row label="Sisa tagihan">
                  <span className={r.due > 0 ? "text-danger" : ""}>
                    {formatRupiah(r.due)}
                  </span>
                </Row>
                <Row label="Lunas">{r.payments.lunas} pesanan</Row>
                <Row label="DP">{r.payments.dp} pesanan</Row>
                <Row label="Belum bayar">{r.payments.belum_bayar} pesanan</Row>
              </dl>
              {r.due > 0 && (
                <Link
                  href={unpaidHref}
                  className={`${secondaryButton} mt-3 w-full`}
                >
                  Lihat yang belum lunas
                  <ChevronRight aria-hidden className="size-4" />
                </Link>
              )}
            </section>

            <section aria-labelledby="terima" className={`${card} p-4`}>
              <h2 id="terima" className="text-sm font-semibold">
                Antar &amp; ambil
              </h2>
              <dl className="divide-rule mt-2 divide-y text-sm tabular-nums">
                <Row label="Diantar">{r.fulfillment.delivery} pesanan</Row>
                <Row label="Ambil sendiri">{r.fulfillment.pickup} pesanan</Row>
                <Row label="Ongkir">{formatRupiah(r.shipping)}</Row>
                {!day &&
                  r.days.length > 1 &&
                  r.days.map((d) => (
                    <Row key={d.date} label={formatShortDate(d.date)}>
                      {d.orders} · {formatRupiah(d.omzet)}
                    </Row>
                  ))}
              </dl>
              {r.missingShipping > 0 && (
                <p className="text-pill-warning-ink mt-2 text-xs font-medium">
                  {r.missingShipping} pesanan antar belum diisi ongkirnya.
                </p>
              )}
            </section>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <ProfitCard p={r.profit} />
          <ExportCard
            locked={!pro}
            href={`/dashboard/po/${poId}/ekspor`}
            description="Semua pesanan PO ini, termasuk yang batal: ringkasan, per pesanan, dan per item."
          />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className={`${card} p-4`}>
      <p className="text-ink-soft text-[0.8125rem]">{label}</p>
      <p className="mt-1 text-lg font-bold tabular-nums">{value}</p>
    </div>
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

/** Penjualan per menu. Laba dan margin per menu hanya di paket Pro. */
function MenuTable({
  rows,
  addons,
  pro,
  showQuota,
}: {
  rows: PoReportMenu[];
  addons: { name: string; qty: number; revenue: number }[];
  pro: boolean;
  showQuota: boolean;
}) {
  return (
    <section aria-labelledby="per-menu" className={`${card} p-4`}>
      <h2
        id="per-menu"
        className="flex flex-wrap items-center gap-2 text-sm font-semibold"
      >
        Penjualan per menu
        {!pro && (
          <span className="text-ink-soft flex items-center gap-1.5 text-xs font-normal">
            <ProBadge /> Laba per menu
          </span>
        )}
      </h2>
      <ul className="divide-rule mt-2 divide-y">
        {rows.map((m) => (
          <li key={m.name} className="py-3">
            <div className="flex items-baseline gap-3">
              <p className="min-w-0 flex-1 text-sm font-semibold">{m.name}</p>
              <p className="text-sm font-semibold tabular-nums">
                {formatRupiah(m.revenue)}
              </p>
            </div>
            <p className="text-ink-soft mt-0.5 text-[0.8125rem] tabular-nums">
              {m.qty} terjual
              {showQuota &&
                m.quota !== null &&
                ` dari ${m.quota} (${percentOf(m.qty / m.quota)})`}
              {pro &&
                m.qty > 0 &&
                (m.profit === null
                  ? " · modal belum diisi"
                  : ` · laba ${formatRupiah(m.profit)}${m.margin === null ? "" : ` (${percentOf(m.margin)})`}`)}
            </p>
          </li>
        ))}
      </ul>
      {addons.length > 0 && (
        <>
          <h3 className="border-rule mt-1 border-t pt-3 text-sm font-semibold">
            Add-on
          </h3>
          <dl className="divide-rule divide-y text-sm tabular-nums">
            {addons.map((a) => (
              <Row key={a.name} label={`${a.name} × ${a.qty}`}>
                {formatRupiah(a.revenue)}
              </Row>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}

const UUID = /^[0-9a-f-]{36}$/i;

/**
 * Laba kotor PO (docs/hpp.md). Tidak ikut ke teks rekap WhatsApp, yang sering diteruskan ke tim
 * dapur. Baris tanpa HPP tidak dihitung sebagai modal 0; labanya ditandai sementara.
 */
function ProfitCard({ p }: { p: PoProfit }) {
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
    <section aria-labelledby="laba" className={`${card} p-4`}>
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
          <p
            className={`mt-3 text-[1.75rem] leading-none font-bold tracking-[-0.02em] tabular-nums ${p.profit < 0 ? "text-danger" : ""}`}
          >
            <span className="text-ink-soft mr-1 text-lg font-semibold">
              {p.profit < 0 ? "−Rp" : "Rp"}
            </span>
            {formatRupiah(Math.abs(p.profit)).replace(/^Rp\s?/, "")}
          </p>
          <p className="text-ink-soft mt-1.5 text-[0.8125rem]">
            {percent !== null && `Margin ${percent} · `}
            {p.orders} pesanan aktif
          </p>
          <dl className="divide-rule mt-4 divide-y text-sm tabular-nums">
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-ink-soft">Nilai pesanan</dt>
              <dd>{formatRupiah(p.revenue)}</dd>
            </div>
            <div className="flex justify-between gap-3 py-2">
              <dt className="text-ink-soft">Modal (HPP)</dt>
              <dd>−{formatRupiah(p.cost)}</dd>
            </div>
          </dl>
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
          Ongkir tidak dihitung. Batal tidak dihitung. Hanya terlihat oleh Anda.
        </p>
      )}
    </section>
  );
}
