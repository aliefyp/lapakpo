import { exportSheets } from "@/lib/domain/ekspor";
import { isPro } from "@/lib/domain/plan";
import { slugify } from "@/lib/domain/store-setup";
import { buildWorkbook } from "@/lib/ekspor/workbook";
import { getExportData, requireOwner } from "@/lib/owner";

/** Excel semua pesanan satu PO (semua tanggal kirimnya), untuk pembukuan per PO. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const [owner, { id }] = await Promise.all([requireOwner(), params]);
  if (!owner.store)
    return new Response("Toko belum terhubung.", { status: 404 });
  const { store } = owner;
  if (!isPro(store))
    return new Response("Ekspor Excel tersedia di paket PRO.", { status: 403 });
  const { data: po } = await owner.supabase
    .from("pre_orders")
    .select("id, title")
    .eq("store_id", store.id)
    .eq("id", id)
    .maybeSingle();
  if (!po) return new Response("Pre Order tidak ditemukan.", { status: 404 });

  const { orders } = await getExportData({
    supabase: owner.supabase,
    store,
    poId: po.id,
  });
  const body = new Uint8Array(
    buildWorkbook(exportSheets(orders, [po], store.timezone)),
  );
  const name = slugify(po.title) || "po";
  return new Response(body, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="pesanan-${store.slug}-${name}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
