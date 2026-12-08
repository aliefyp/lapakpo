import type { NextRequest } from "next/server";
import { exportSheets } from "@/lib/domain/ekspor";
import { isPro } from "@/lib/domain/plan";
import { shiftMonth } from "@/lib/domain/keuangan";
import { rangeMonths, reportPeriod } from "@/lib/domain/laporan";
import { localToday } from "@/lib/domain/schedule";
import { buildWorkbook } from "@/lib/ekspor/workbook";
import { getExportData, requireOwner } from "@/lib/owner";

/** Excel pesanan untuk pembukuan, periode sama dengan halaman Laporan (`?bulan=&rentang=`). */
export async function GET(request: NextRequest) {
  const owner = await requireOwner();
  if (!owner.store)
    return new Response("Toko belum terhubung.", { status: 404 });
  const { store } = owner;
  if (!isPro(store))
    return new Response("Ekspor Excel tersedia di paket PRO.", { status: 403 });
  const params = request.nextUrl.searchParams;
  const current = localToday(store.timezone).slice(0, 7);
  const { end, span } = reportPeriod(
    {
      bulan: params.get("bulan") ?? undefined,
      rentang: params.get("rentang") ?? undefined,
    },
    current,
  );
  const months = rangeMonths(end, span);
  const { orders, pos } = await getExportData({
    supabase: owner.supabase,
    store,
    from: `${months[0]}-01`,
    to: `${shiftMonth(end, 1)}-01`,
  });
  const body = new Uint8Array(
    buildWorkbook(exportSheets(orders, pos, store.timezone)),
  );
  const period = span === 1 ? end : `${months[0]}_${end}`;
  return new Response(body, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="pesanan-${store.slug}-${period}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
