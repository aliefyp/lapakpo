import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

// Default Supabase lokal (lihat .env.example).
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const PUBLISHABLE =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH";
const SECRET =
  process.env.SUPABASE_SECRET_KEY ??
  "sb_secret_N7UND0UgjKTVK-Uodkm0Hg_xSvEMPvz";

export type Db = SupabaseClient<Database>;

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

export const anon = (): Db =>
  createClient<Database>(URL, PUBLISHABLE, noSession);
export const admin = (): Db => createClient<Database>(URL, SECRET, noSession);

export const DEMO_STORE_ID = "22222222-2222-2222-2222-222222222222";
export const DEMO_OWNER_ID = "11111111-1111-1111-1111-111111111111";
export const DEMO_OWNER = {
  email: "owner@demo.larisin.id",
  password: "demo12345",
};

/**
 * Toko khusus tes (milik owner demo) agar data tes tidak mengotori toko demo.
 * Dibuat sekali per proses tes.
 */
let testStore: Promise<{
  storeId: string;
  brownies: string;
  nastar: string;
}> | null = null;

export function getTestStore() {
  testStore ??= (async () => {
    const db = admin();
    const { data: store, error } = await db
      .from("stores")
      .insert({
        owner_id: DEMO_OWNER_ID,
        slug: `tes-${crypto.randomUUID().slice(0, 8)}`,
        name: "Toko Tes",
        wa_number: "6281200000000",
      })
      .select()
      .single();
    if (error) throw error;
    const { data: products, error: productError } = await db
      .from("products")
      .insert([
        { store_id: store.id, name: "Brownies Panggang", base_price: 85000 },
        { store_id: store.id, name: "Nastar Premium", base_price: 120000 },
      ])
      .select();
    if (productError) throw productError;
    return {
      storeId: store.id,
      brownies: products.find((p) => p.name === "Brownies Panggang")!.id,
      nastar: products.find((p) => p.name === "Nastar Premium")!.id,
    };
  })();
  return testStore;
}

export async function signIn(email: string, password: string): Promise<Db> {
  const client = anon();
  const { error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return client;
}

export function isoDate(daysFromToday: number): string {
  // Tanggal lokal WIB, sama seperti perhitungan di database.
  const now = new Date(Date.now() + 7 * 3600_000);
  now.setUTCDate(now.getUTCDate() + daysFromToday);
  return now.toISOString().slice(0, 10);
}

type PoOverrides = Partial<
  Database["public"]["Tables"]["pre_orders"]["Insert"]
>;

/** Membuat PO baru di toko tes berisi brownies (kuota) dan nastar (tanpa kuota). */
export async function createPo(
  db: Db,
  overrides: PoOverrides = {},
  browniesQuota: number | null = 5,
) {
  const store = await getTestStore();
  // Satu toko hanya boleh punya satu PO dibuka; tutup PO tes sebelumnya.
  if ((overrides.status ?? "open") === "open") {
    const { error: closeError } = await admin()
      .from("pre_orders")
      .update({ status: "closed" })
      .eq("store_id", store.storeId)
      .eq("status", "open");
    if (closeError) throw closeError;
  }
  const { data: po, error } = await db
    .from("pre_orders")
    .insert({
      store_id: store.storeId,
      title: "PO Tes",
      status: "open",
      closes_at: new Date(Date.now() + 86_400_000).toISOString(),
      delivery_date: isoDate(3),
      ...overrides,
    })
    .select()
    .single();
  if (error) throw error;
  const { data: items, error: itemsError } = await db
    .from("po_items")
    .insert([
      {
        pre_order_id: po.id,
        product_id: store.brownies,
        price: 80000,
        quota: browniesQuota,
      },
      {
        pre_order_id: po.id,
        product_id: store.nastar,
        price: 100000,
        quota: null,
      },
    ])
    .select();
  if (itemsError) throw itemsError;
  const brownies = items.find((i) => i.product_id === store.brownies)!;
  const nastar = items.find((i) => i.product_id === store.nastar)!;
  return { po, brownies, nastar };
}

type OrderArgs = Database["public"]["Functions"]["create_order"]["Args"];

export function orderArgs(
  overrides: Partial<OrderArgs> & Pick<OrderArgs, "p_pre_order_id" | "p_items">,
): OrderArgs {
  return {
    p_customer_name: "Pemesan Tes",
    p_customer_wa: "6281111111111",
    p_fulfillment: "pickup",
    p_address: "",
    p_address_note: "",
    p_time_note: "",
    p_notes: "",
    p_idempotency_key: crypto.randomUUID(),
    ...overrides,
  };
}

export type CreateOrderResult =
  | { ok: true; order_id: string; code: string; access_token: string }
  | {
      ok: false;
      error: string;
      items?: { po_item_id: string; product_name: string; remaining: number }[];
    };

export async function createOrder(
  db: Db,
  args: OrderArgs,
): Promise<CreateOrderResult> {
  const { data, error } = await db.rpc("create_order", args);
  if (error) throw error;
  return data as CreateOrderResult;
}
