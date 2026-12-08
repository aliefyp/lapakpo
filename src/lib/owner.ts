import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createSessionClient } from "@/lib/supabase/server";
import { isPoOpen, localToday } from "@/lib/domain/schedule";
import type { OverviewOrder, OverviewPo } from "@/lib/domain/overview";
import type { FinanceOrder } from "@/lib/domain/keuangan";
import type {
  HistoryOrder,
  ReportOrder,
  ReportPoItem,
} from "@/lib/domain/laporan";
import type { KitchenOrder } from "@/lib/domain/kitchen";
import type { ExportOrder, ExportPo } from "@/lib/domain/ekspor";
import { parseAddons, type AddonSnap } from "@/lib/domain/addons";
import type { CurrentCosts, ProfitAddon } from "@/lib/domain/profit";
import type { PoReportOrder } from "@/lib/domain/po-report";

/**
 * Sesi owner dan tokonya. Mengarahkan ke /masuk bila belum masuk. Di-cache per request karena
 * kerangka dashboard dan halamannya sama-sama membutuhkannya.
 */
export const requireOwner = cache(async function requireOwner() {
  // Sesi selalu dibaca saat request; Supabase memakai waktu saat ini untuk memeriksa token.
  await connection();
  const supabase = await createSessionClient();
  // Klaim JWT diverifikasi di server ini lewat JWKS yang di-cache, tanpa perjalanan ke Supabase
  // Auth seperti `getUser()`. RLS tetap memeriksa token di setiap query.
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub;
  if (!userId) redirect("/masuk");
  const user = { id: userId };
  const { data: store } = await supabase
    .from("stores")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at")
    .limit(1)
    .maybeSingle();
  return { supabase, user, store };
});

type Owner = Awaited<ReturnType<typeof requireOwner>>;
export type OwnerStore = NonNullable<Owner["store"]>;
export type OwnerClient = Owner["supabase"];

export type DashboardOrder = KitchenOrder & {
  id: string;
  pre_order_id: string;
  /** Token di link halaman pesanan pemesan (`/{slug}/pesanan/{kode}?t=…`). */
  access_token: string;
  payment_method: "transfer" | "qris" | "cod" | "tunai" | null;
};

/** Menu PO dengan kuotanya (null: tanpa batas), untuk rekap produksi. */
export type QuotaLine = { name: string; quota: number | null };

export type DashboardPo = {
  id: string;
  title: string;
  status: "draft" | "open" | "closed";
  closes_at: string;
  delivery_date: string;
  /** Pilihan tanggal antar/ambil; lebih dari satu berarti pemesan memilih. */
  delivery_dates: string[];
  shipping_mode: "flat" | "dinamis";
};

/**
 * Papan pesanan satu Pre Order. PO beberapa tanggal: halaman menyaring pesanan per tanggal
 * (`delivery_date` pesanan) untuk rekap produksi dan daftar antar; kuota tetap total per PO. `po` null bila PO tidak ada atau bukan milik toko ini.
 */
export async function getDashboard(
  { supabase, store }: { supabase: Owner["supabase"]; store: OwnerStore },
  poId: string,
) {
  const today = localToday(store.timezone);
  // PO, pesanan, dan menu hanya butuh id PO dan toko, jadi diambil bersamaan (satu perjalanan ke
  // database, bukan dua). Pesanan dan menu dibuang bila PO ternyata bukan milik toko ini.
  const [{ data: po }, { data: rows }, { data: items }] = await Promise.all([
    supabase
      .from("pre_orders")
      .select(
        "id, title, status, closes_at, delivery_date, delivery_dates, shipping_mode",
      )
      .eq("store_id", store.id)
      .eq("id", poId)
      .maybeSingle(),
    supabase
      .from("orders")
      .select(
        "id, pre_order_id, access_token, code, customer_name, customer_wa, fulfillment, address, address_note, address_lat, address_lng, delivery_date, time_note, notes, status, payment_status, paid_amount, payment_method, shipping_fee, discount, created_at, order_items(product_name, price, qty, addons)",
      )
      .eq("store_id", store.id)
      .eq("pre_order_id", poId)
      .order("created_at"),
    supabase
      .from("po_items")
      .select("quota, sort, products(name)")
      .eq("pre_order_id", poId)
      .order("sort"),
  ]);

  let orders: DashboardOrder[] = [];
  let menu: QuotaLine[] = [];
  if (po) {
    orders = (rows ?? []).map(({ order_items, ...o }) => ({
      ...o,
      items: order_items.map((i) => ({ ...i, addons: parseAddons(i.addons) })),
      shipping_mode: po.shipping_mode,
    }));
    menu = (items ?? []).map((item) => ({
      name: item.products?.name ?? "",
      quota: item.quota,
    }));
  }

  return { today, po: po as DashboardPo | null, orders, menu };
}

/** Salinan add-on di pesanan beserta HPP-nya (parseAddons membuang HPP untuk tampilan). */
function parseCostedAddons(value: unknown): ProfitAddon[] {
  const hppOf = new Map<string, number>();
  if (Array.isArray(value))
    for (const a of value)
      if (a && typeof a === "object" && typeof a.hpp === "number")
        hppOf.set(String(a.id), a.hpp);
  return parseAddons(value).map((a) => ({
    ...a,
    hpp: hppOf.get(a.id) ?? null,
  }));
}

/**
 * Data tab Laporan satu PO (docs/hpp.md): pesanan beserta salinan HPP, dan HPP katalog untuk
 * salinan yang kosong. Hanya untuk owner: tabel biaya dilindungi RLS.
 */
export async function getPoReportData(
  { supabase, store }: { supabase: Owner["supabase"]; store: OwnerStore },
  poId: string,
): Promise<{ orders: PoReportOrder[]; costs: CurrentCosts }> {
  const [{ data: rows, error }, { data: poItems }] = await Promise.all([
    supabase
      .from("orders")
      .select(
        "status, payment_status, paid_amount, discount, shipping_fee, fulfillment, delivery_date, customer_wa, order_items(po_item_id, product_name, price, qty, hpp, addons)",
      )
      .eq("store_id", store.id)
      .eq("pre_order_id", poId),
    supabase.from("po_items").select("id, product_id").eq("pre_order_id", poId),
  ]);
  if (error) throw new Error(error.message);
  const productOf = new Map(
    (poItems ?? []).map((item) => [item.id, item.product_id]),
  );
  const orders = (rows ?? []).map(({ order_items, ...o }) => ({
    ...o,
    lines: order_items.map((i) => ({
      productId: productOf.get(i.po_item_id) ?? null,
      productName: i.product_name,
      qty: i.qty,
      price: i.price,
      hpp: i.hpp,
      addons: parseCostedAddons(i.addons),
    })),
  }));

  const productIds = [...new Set(productOf.values())];
  const addonIds = [
    ...new Set(
      orders.flatMap((o) => o.lines.flatMap((l) => l.addons.map((a) => a.id))),
    ),
  ];
  const [{ data: productCosts }, { data: addonCosts }] = await Promise.all([
    productIds.length
      ? supabase
          .from("product_costs")
          .select("product_id, hpp")
          .in("product_id", productIds)
      : Promise.resolve({ data: [] }),
    addonIds.length
      ? supabase
          .from("addon_costs")
          .select("addon_id, hpp")
          .in("addon_id", addonIds)
      : Promise.resolve({ data: [] }),
  ]);

  return {
    orders,
    costs: {
      products: new Map((productCosts ?? []).map((c) => [c.product_id, c.hpp])),
      addons: new Map((addonCosts ?? []).map((c) => [c.addon_id, c.hpp])),
    },
  };
}

export type EditorMenuItem = {
  id: string;
  name: string;
  price: number;
  remaining: number | null;
  /** Add-on aktif yang terpasang ke menu ini. */
  addons: AddonSnap[];
};

/** Menu PO untuk editor owner, dengan sisa kuota tanpa menghitung pesanan yang sedang diubah. */
export async function getEditorMenu(
  supabase: Owner["supabase"],
  poId: string,
  excludeOrderId?: string,
): Promise<EditorMenuItem[]> {
  const [{ data: items }, { data: usage }, { data: own }] = await Promise.all([
    supabase
      .from("po_items")
      .select(
        "id, price, quota, sort, products(name, product_addons(addons(id, name, price, is_active, sort)))",
      )
      .eq("pre_order_id", poId)
      .order("sort"),
    supabase.rpc("po_item_usage", { p_pre_order_id: poId }),
    excludeOrderId
      ? supabase
          .from("order_items")
          .select("po_item_id, qty")
          .eq("order_id", excludeOrderId)
      : Promise.resolve({ data: [] as { po_item_id: string; qty: number }[] }),
  ]);
  const used = new Map((usage ?? []).map((u) => [u.po_item_id, u.used]));
  for (const line of own ?? [])
    used.set(line.po_item_id, (used.get(line.po_item_id) ?? 0) - line.qty);
  return (items ?? []).map((item) => ({
    id: item.id,
    name: item.products?.name ?? "",
    price: item.price,
    remaining:
      item.quota === null
        ? null
        : Math.max(item.quota - Math.max(used.get(item.id) ?? 0, 0), 0),
    addons: (item.products?.product_addons ?? [])
      .flatMap((pa) => (pa.addons?.is_active ? [pa.addons] : []))
      .sort((a, b) => a.sort - b.sort || a.name.localeCompare(b.name))
      .map(({ id, name, price }) => ({ id, name, price })),
  }));
}

export async function getOrderForEdit(
  supabase: Owner["supabase"],
  storeId: string,
  orderId: string,
) {
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return null;
  const { data } = await supabase
    .from("orders")
    .select(
      "*, order_items(po_item_id, product_name, price, qty, addons), pre_orders(title, shipping_mode, delivery_dates)",
    )
    .eq("id", orderId)
    .eq("store_id", storeId)
    .maybeSingle();
  if (!data) return null;
  return {
    ...data,
    order_items: data.order_items.map((i) => ({
      ...i,
      addons: parseAddons(i.addons),
    })),
  };
}

/** Add-on toko untuk form menu: aktif dulu, lalu urutan yang ditentukan owner. */
export async function storeAddons(
  supabase: Owner["supabase"],
  storeId: string,
) {
  const { data } = await supabase
    .from("addons")
    .select("id, name, price, is_active")
    .eq("store_id", storeId)
    .order("is_active", { ascending: false })
    .order("sort")
    .order("name");
  return data ?? [];
}

/** Kategori toko untuk form menu dan katalog: urutan owner, lalu nama. */
export async function storeCategories(
  supabase: Owner["supabase"],
  storeId: string,
) {
  const { data } = await supabase
    .from("categories")
    .select("id, name, description, sort")
    .eq("store_id", storeId)
    .order("sort")
    .order("name");
  return data ?? [];
}

/**
 * Bahan Dashboard: PO terbaru toko, pesanan ringan semua PO itu, dan papan lengkap PO yang sedang
 * dibuka (untuk kuota). Dua perjalanan ke database: daftar PO dulu, lalu sisanya bersamaan.
 */
export async function getOverview({
  supabase,
  store,
}: {
  supabase: Owner["supabase"];
  store: OwnerStore;
}) {
  const { data: poRows } = await supabase
    .from("pre_orders")
    .select("id, title, status, closes_at, delivery_date, shipping_mode")
    .eq("store_id", store.id)
    .order("delivery_date", { ascending: false })
    .limit(8);
  const pos = (poRows ?? []) as OverviewPo[];
  // Semua PO yang sedang dibuka, tidak dibatasi ke 8 PO terbaru.
  const { data: openRows } = await supabase
    .from("pre_orders")
    .select(
      "id, title, status, closes_at, delivery_date, delivery_dates, shipping_mode",
    )
    .eq("store_id", store.id)
    .eq("status", "open")
    .gt("closes_at", new Date().toISOString())
    .order("closes_at");
  const opened = ((openRows ?? []) as OverviewPo[]).filter((po) =>
    isPoOpen(po),
  );
  const orderPoIds = [...new Set([...pos, ...opened].map((po) => po.id))];
  const [{ data: orderRows }, boards] = await Promise.all([
    orderPoIds.length > 0
      ? supabase
          .from("orders")
          .select(
            "id, pre_order_id, status, payment_status, paid_amount, fulfillment, shipping_fee, subtotal, discount, delivery_date",
          )
          .eq("store_id", store.id)
          .in("pre_order_id", orderPoIds)
          .limit(2000)
      : Promise.resolve({ data: [] }),
    Promise.all(opened.map((po) => getDashboard({ supabase, store }, po.id))),
  ]);
  return {
    today: localToday(store.timezone),
    pos,
    opens: opened.map((po, i) => ({ po, board: boards[i] })),
    orders: (orderRows ?? []) as OverviewOrder[],
  };
}

/** Pesanan berstatus Baru di semua PO toko, untuk penanda di menu Pre Order. */
export const getNewOrderCount = cache(async function getNewOrderCount() {
  const { supabase, store } = await requireOwner();
  if (!store) return 0;
  const { count } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("store_id", store.id)
    .eq("status", "baru");
  return count ?? 0;
});

/** Ambil semua baris per halaman: API Supabase memotong satu permintaan di `max_rows` (1000). */
async function fetchAll(
  page: (
    from: number,
    to: number,
  ) => PromiseLike<{
    data: unknown[] | null;
    error: { message: string } | null;
  }>,
): Promise<unknown[]> {
  const size = 1000;
  const rows: unknown[] = [];
  for (let from = 0; ; from += size) {
    const { data, error } = await page(from, from + size - 1);
    // Angka keuangan yang diam-diam kurang lebih berbahaya daripada halaman error.
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < size) return rows;
  }
}

const FINANCE_ORDER =
  "id, code, pre_order_id, status, payment_status, paid_amount, fulfillment, shipping_fee, subtotal, discount, delivery_date, customer_name, customer_wa";

/**
 * Data keuangan sejak `since` (YYYY-MM-DD, tanggal kirim): PO dan pesanannya beserta item untuk
 * menu terlaris. `unpaid` berisi pesanan belum lunas dari semua bulan, untuk daftar tagihan.
 * Tanggal kirim pesanan selalu sama dengan PO-nya (trigger orders_delivery_date_from_po).
 */
export async function getFinance({
  supabase,
  store,
  since,
}: {
  supabase: Owner["supabase"];
  store: OwnerStore;
  since: string;
}) {
  const [{ data: poRows, error: poError }, orders, unpaid] = await Promise.all([
    supabase
      .from("pre_orders")
      .select("id, title, status, closes_at, delivery_date, shipping_mode")
      .eq("store_id", store.id)
      .gte("delivery_date", since),
    fetchAll((from, to) =>
      supabase
        .from("orders")
        .select(`${FINANCE_ORDER}, order_items(product_name, qty)`)
        .eq("store_id", store.id)
        .gte("delivery_date", since)
        .order("id")
        .range(from, to),
    ),
    fetchAll((from, to) =>
      supabase
        .from("orders")
        .select(FINANCE_ORDER)
        .eq("store_id", store.id)
        .neq("status", "batal")
        .neq("payment_status", "lunas")
        .order("id")
        .range(from, to),
    ),
  ]);
  if (poError) throw new Error(poError.message);
  return {
    pos: (poRows ?? []) as OverviewPo[],
    orders: orders as FinanceOrder[],
    unpaid: unpaid as FinanceOrder[],
  };
}

type ReportOrderRow = Omit<ReportOrder, "lines"> & {
  order_items: {
    po_item_id: string;
    product_name: string;
    price: number;
    qty: number;
    hpp: number | null;
    addons: unknown;
  }[];
};

/**
 * Data halaman Laporan sejak `since` (YYYY-MM-DD, tanggal kirim): PO, pesanan dengan baris menu
 * dan HPP, kuota per baris PO, HPP katalog saat ini (cadangan bila salinan kosong, sama seperti
 * poProfit), dan tagihan dari semua bulan. `history` (riwayat pelanggan semua bulan) hanya
 * dimuat bila diminta, untuk tab Pelanggan.
 */
export async function getReport({
  supabase,
  store,
  since,
  history = false,
}: {
  supabase: Owner["supabase"];
  store: OwnerStore;
  since: string;
  history?: boolean;
}) {
  const PO = "id, title, status, closes_at, delivery_date, shipping_mode";
  const [{ data: poRows, error: poError }, orderRows, unpaid, past] =
    await Promise.all([
      supabase
        .from("pre_orders")
        .select(PO)
        .eq("store_id", store.id)
        .gte("delivery_date", since),
      fetchAll((from, to) =>
        supabase
          .from("orders")
          .select(
            `${FINANCE_ORDER}, order_items(po_item_id, product_name, price, qty, hpp, addons)`,
          )
          .eq("store_id", store.id)
          .gte("delivery_date", since)
          .order("id")
          .range(from, to),
      ),
      fetchAll((from, to) =>
        supabase
          .from("orders")
          .select(FINANCE_ORDER)
          .eq("store_id", store.id)
          .neq("status", "batal")
          .neq("payment_status", "lunas")
          .order("id")
          .range(from, to),
      ),
      history
        ? Promise.all([
            fetchAll((from, to) =>
              supabase
                .from("pre_orders")
                .select(PO)
                .eq("store_id", store.id)
                .neq("status", "draft")
                .order("id")
                .range(from, to),
            ),
            fetchAll((from, to) =>
              supabase
                .from("orders")
                .select("pre_order_id, status, customer_name, customer_wa")
                .eq("store_id", store.id)
                .neq("status", "batal")
                .order("id")
                .range(from, to),
            ),
          ])
        : null,
    ]);
  if (poError) throw new Error(poError.message);
  const pos = (poRows ?? []) as OverviewPo[];

  const poIds = pos.map((po) => po.id);
  const { data: itemRows, error: itemError } = poIds.length
    ? await supabase
        .from("po_items")
        .select("id, pre_order_id, product_id, quota")
        .in("pre_order_id", poIds)
    : { data: [], error: null };
  if (itemError) throw new Error(itemError.message);
  const productOf = new Map((itemRows ?? []).map((i) => [i.id, i.product_id]));

  const orders: ReportOrder[] = (orderRows as ReportOrderRow[]).map(
    ({ order_items, ...o }) => ({
      ...o,
      lines: order_items.map((i) => ({
        poItemId: i.po_item_id,
        productId: productOf.get(i.po_item_id) ?? null,
        productName: i.product_name,
        qty: i.qty,
        price: i.price,
        hpp: i.hpp,
        addons: parseCostedAddons(i.addons),
      })),
    }),
  );

  const productIds = [...new Set(productOf.values())];
  const addonIds = [
    ...new Set(
      orders.flatMap((o) => o.lines.flatMap((l) => l.addons.map((a) => a.id))),
    ),
  ];
  const [{ data: productCosts }, { data: addonCosts }] = await Promise.all([
    productIds.length
      ? supabase
          .from("product_costs")
          .select("product_id, hpp")
          .in("product_id", productIds)
      : Promise.resolve({ data: [] }),
    addonIds.length
      ? supabase
          .from("addon_costs")
          .select("addon_id, hpp")
          .in("addon_id", addonIds)
      : Promise.resolve({ data: [] }),
  ]);

  return {
    pos,
    orders,
    poItems: (itemRows ?? []).map(({ id, pre_order_id, quota }) => ({
      id,
      pre_order_id,
      quota,
    })) as ReportPoItem[],
    costs: {
      products: new Map((productCosts ?? []).map((c) => [c.product_id, c.hpp])),
      addons: new Map((addonCosts ?? []).map((c) => [c.addon_id, c.hpp])),
    },
    unpaid: unpaid as FinanceOrder[],
    history: past
      ? { pos: past[0] as OverviewPo[], orders: past[1] as HistoryOrder[] }
      : null,
  };
}

/**
 * Pesanan untuk ekspor Excel: dengan tanggal kirim di [from, to) (YYYY-MM-DD) lintas PO, atau semua
 * pesanan satu PO (`poId`).
 * Pesanan batal ikut, supaya pembukuan bisa mencocokkannya.
 */
export async function getExportData({
  supabase,
  store,
  ...filter
}: {
  supabase: Owner["supabase"];
  store: OwnerStore;
} & ({ from: string; to: string } | { poId: string })): Promise<{
  orders: ExportOrder[];
  pos: ExportPo[];
}> {
  const rows = (await fetchAll((start, end) => {
    const query = supabase
      .from("orders")
      .select(
        "code, created_at, delivery_date, pre_order_id, customer_name, customer_wa, fulfillment, address, address_note, address_lat, address_lng, notes, status, payment_status, payment_method, paid_amount, shipping_fee, discount, order_items(product_name, price, qty, hpp, addons)",
      )
      .eq("store_id", store.id);
    return (
      "poId" in filter
        ? query.eq("pre_order_id", filter.poId)
        : query.gte("delivery_date", filter.from).lt("delivery_date", filter.to)
    )
      .order("id")
      .range(start, end);
  })) as (Omit<ExportOrder, "items"> & {
    order_items: (Omit<ExportOrder["items"][number], "addons"> & {
      addons: unknown;
    })[];
  })[];
  const orders = rows.map(({ order_items, ...o }) => ({
    ...o,
    items: order_items.map(({ addons, ...i }) => ({
      ...i,
      addons: parseAddons(addons),
    })),
  }));
  const ids = [...new Set(orders.map((o) => o.pre_order_id))];
  const { data: pos, error } = ids.length
    ? await supabase.from("pre_orders").select("id, title").in("id", ids)
    : { data: [], error: null };
  if (error) throw new Error(error.message);
  return { orders, pos: pos ?? [] };
}
