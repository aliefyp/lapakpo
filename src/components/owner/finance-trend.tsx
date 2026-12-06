"use client";

import { useState } from "react";
import Link from "next/link";
import { formatRupiah } from "@/lib/domain/format";

export type TrendPoint = {
  month: string;
  short: string;
  label: string;
  /** Halaman bulan ini (tab dan parameter lain ikut). */
  href: string;
  /** Bulan ini termasuk rentang yang sedang dilihat. */
  active: boolean;
  omzet: number;
  /** Null bila belum ada HPP untuk bulan itu. */
  profit: number | null;
  orders: number;
  pos: number;
};

type Metric = "omzet" | "profit" | "orders" | "pos";

const METRICS: { key: Metric; label: string }[] = [
  { key: "omzet", label: "Omzet" },
  { key: "profit", label: "Laba" },
  { key: "orders", label: "Pesanan" },
  { key: "pos", label: "Pre Order" },
];

/** 1.250.000 → "1,3 jt"; 450.000 → "450 rb". */
function compact(n: number): string {
  const sign = n < 0 ? "−" : "";
  const a = Math.abs(n);
  if (a >= 1_000_000)
    return `${sign}${(a / 1_000_000).toFixed(1).replace(".", ",")} jt`;
  if (a >= 1_000) return `${sign}${Math.round(a / 1_000)} rb`;
  return `${sign}${a}`;
}

/**
 * Grafik beberapa bulan dengan pilihan omzet, laba, pesanan, atau Pre Order. Bulan dalam rentang
 * yang dilihat ditandai gelap; menekan batang membuka bulan itu saja.
 */
export function FinanceTrend({ points }: { points: TrendPoint[] }) {
  const hasProfit = points.some((p) => p.profit !== null);
  const metrics = METRICS.filter((m) => m.key !== "profit" || hasProfit);
  const [metric, setMetric] = useState<Metric>("omzet");
  const valueOf = (p: TrendPoint) => p[metric] ?? 0;
  const peak = Math.max(...points.map((p) => valueOf(p)), 1);
  const money = metric === "omzet" || metric === "profit";
  const show = (p: TrendPoint) => {
    if (metric === "profit" && p.profit === null) return "–";
    const v = valueOf(p);
    return money ? (v !== 0 ? compact(v) : "") : String(v);
  };
  const spoken = (p: TrendPoint) =>
    metric === "omzet"
      ? `omzet ${formatRupiah(p.omzet)}`
      : metric === "profit"
        ? p.profit === null
          ? "laba belum bisa dihitung"
          : `laba ${formatRupiah(p.profit)}`
        : metric === "orders"
          ? `${p.orders} pesanan`
          : `${p.pos} Pre Order`;

  return (
    <div>
      <div
        role="group"
        aria-label="Pilih grafik"
        className="bg-field inline-flex max-w-full overflow-x-auto rounded-full p-1"
      >
        {metrics.map((m) => (
          <button
            key={m.key}
            type="button"
            aria-pressed={metric === m.key}
            onClick={() => setMetric(m.key)}
            className={`h-9 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors ${
              metric === m.key
                ? "bg-ground text-ink"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <ol
        className={`mt-5 flex h-44 items-end ${points.length > 6 ? "gap-1" : "gap-2"}`}
      >
        {points.map((p) => {
          const value = valueOf(p);
          return (
            <li
              key={p.month}
              className="flex h-full min-w-0 flex-1 flex-col gap-1.5"
            >
              <span
                className={`truncate text-center text-[0.6875rem] tabular-nums ${p.active ? "text-ink font-semibold" : "text-ink-soft"}`}
              >
                {show(p)}
              </span>
              {/* Batang hanya mengisi area ini, supaya label di atas dan di bawahnya tetap di tempat. */}
              <div className="flex min-h-0 flex-1 items-end">
                <Link
                  href={p.href}
                  aria-current={p.active ? "date" : undefined}
                  className={`block w-full rounded-t-md transition-colors ${p.active ? "bg-ink" : "bg-gray-300 hover:bg-gray-400"}`}
                  style={{
                    height: `${Math.max((Math.max(value, 0) / peak) * 100, value > 0 ? 4 : 0)}%`,
                    minHeight: 2,
                  }}
                  title={`${p.label}: ${spoken(p)}`}
                >
                  <span className="sr-only">
                    {p.label}, {spoken(p)}
                  </span>
                </Link>
              </div>
              <span
                className={`truncate text-center text-xs ${p.active ? "font-semibold" : "text-ink-soft"}`}
              >
                {p.short}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
