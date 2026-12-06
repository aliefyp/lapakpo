"use client";

import { useState } from "react";
import Link from "next/link";
import { formatRupiah } from "@/lib/domain/format";

export type TrendPoint = {
  month: string;
  short: string;
  label: string;
  omzet: number;
  orders: number;
  pos: number;
};

const METRICS = [
  { key: "omzet", label: "Omzet" },
  { key: "orders", label: "Pesanan" },
  { key: "pos", label: "Pre Order" },
] as const;

type Metric = (typeof METRICS)[number]["key"];

/** 1.250.000 → "1,3 jt"; 450.000 → "450 rb". */
function compact(n: number): string {
  if (n >= 1_000_000)
    return `${(n / 1_000_000).toFixed(1).replace(".", ",")} jt`;
  if (n >= 1_000) return `${Math.round(n / 1_000)} rb`;
  return String(n);
}

/**
 * Tren 6 bulan dengan tiga grafik (omzet, pesanan, Pre Order) yang dipilih lewat toggle. Batang
 * bulan yang sedang dilihat ditandai gelap; menekan batang membuka bulan itu.
 */
export function FinanceTrend({
  points,
  active,
}: {
  points: TrendPoint[];
  active: string;
}) {
  const [metric, setMetric] = useState<Metric>("omzet");
  const values = points.map((p) => p[metric]);
  const peak = Math.max(...values, 1);
  const show = (n: number) =>
    metric === "omzet" ? (n > 0 ? compact(n) : "") : String(n);
  const spoken = (p: TrendPoint) =>
    metric === "omzet"
      ? formatRupiah(p.omzet)
      : metric === "orders"
        ? `${p.orders} pesanan`
        : `${p.pos} Pre Order`;

  return (
    <div>
      <div
        role="group"
        aria-label="Pilih grafik"
        className="bg-field inline-flex rounded-full p-1"
      >
        {METRICS.map((m) => (
          <button
            key={m.key}
            type="button"
            aria-pressed={metric === m.key}
            onClick={() => setMetric(m.key)}
            className={`h-9 rounded-full px-4 text-sm font-semibold transition-colors ${
              metric === m.key
                ? "bg-ground text-ink"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <ol className="mt-5 flex h-44 items-end gap-2">
        {points.map((p) => {
          const value = p[metric];
          const current = p.month === active;
          return (
            <li
              key={p.month}
              className="flex h-full min-w-0 flex-1 flex-col gap-1.5"
            >
              <span
                className={`truncate text-center text-[0.6875rem] tabular-nums ${current ? "text-ink font-semibold" : "text-ink-soft"}`}
              >
                {show(value)}
              </span>
              {/* Batang hanya mengisi area ini, supaya label di atas dan di bawahnya tetap di tempat. */}
              <div className="flex min-h-0 flex-1 items-end">
                <Link
                  href={`/dashboard/keuangan?bulan=${p.month}`}
                  aria-current={current ? "date" : undefined}
                  className={`block w-full rounded-t-md transition-colors ${current ? "bg-ink" : "bg-gray-300 hover:bg-gray-400"}`}
                  style={{
                    height: `${Math.max((value / peak) * 100, value > 0 ? 4 : 0)}%`,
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
                className={`text-center text-xs ${current ? "font-semibold" : "text-ink-soft"}`}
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
