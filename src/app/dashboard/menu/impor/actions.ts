"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { flash } from "@/lib/flash";
import { requireOwner, type OwnerClient } from "@/lib/owner";
import {
  parseMenuRows,
  type ImportItem,
  type ImportPlan,
} from "@/lib/menu-import/parse";
import { readMenuWorkbook } from "@/lib/menu-import/workbook";

const MAX_BYTES = 1_000_000;
const MAX_ROWS = 500;

export type PreviewResult =
  | { ok: true; plan: ImportPlan; newCategories: string[] }
  | { ok: false; error: string };

/** Baca dan periksa berkas tanpa menulis apa pun. Dipakai pratinjau dan saat impor. */
async function planFrom(
  form: FormData,
  supabase: OwnerClient,
  storeId: string,
): Promise<
  | { ok: true; plan: ImportPlan; newCategories: string[] }
  | { ok: false; error: string }
> {
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0)
    return { ok: false, error: "Pilih berkas Excel (.xlsx) dulu." };
  if (file.size > MAX_BYTES)
    return { ok: false, error: "Berkas terlalu besar (maksimal 1 MB)." };

  let read;
  try {
    read = readMenuWorkbook(await file.arrayBuffer());
  } catch {
    return {
      ok: false,
      error:
        "Berkas tidak bisa dibaca. Pastikan formatnya .xlsx dari template.",
    };
  }
  if (read.missing.length > 0)
    return {
      ok: false,
      error: `Kolom ${read.missing.join(" dan ")} tidak ditemukan. Unduh template terbaru.`,
    };
  if (read.rows.length > MAX_ROWS)
    return {
      ok: false,
      error: `Maksimal ${MAX_ROWS} baris per impor. Bagi berkasnya.`,
    };

  const { data: menus, error: menuError } = await supabase
    .from("products")
    .select("name")
    .eq("store_id", storeId)
    .is("parent_id", null);
  if (menuError)
    return { ok: false, error: "Menu toko belum bisa dibaca. Coba lagi." };

  const plan = parseMenuRows(read.rows, {
    names: (menus ?? []).map((m) => m.name),
  });

  const { data: categories } = await supabase
    .from("categories")
    .select("name")
    .eq("store_id", storeId);
  const known = new Set(
    (categories ?? []).map((c) => c.name.trim().toLowerCase()),
  );
  const newCategories = [
    ...new Set(
      plan.items
        .map((i) => i.category)
        .filter((c): c is string => !!c && !known.has(c.toLowerCase())),
    ),
  ];
  return { ok: true, plan, newCategories };
}

/** Pratinjau: apa yang akan dibuat, apa yang dilewati, dan baris mana yang salah. */
export async function previewMenuImport(
  form: FormData,
): Promise<PreviewResult> {
  const { supabase, store } = await requireOwner();
  if (!store) return { ok: false, error: "Toko tidak ditemukan." };
  return planFrom(form, supabase, store.id);
}

/** Impor: menu yang valid dan belum ada dibuat; yang lain dilewati dan dilaporkan. */
export async function commitMenuImport(form: FormData): Promise<void> {
  const { supabase, store } = await requireOwner();
  if (!store) return;
  const result = await planFrom(form, supabase, store.id);
  if (!result.ok) {
    await flash(result.error);
    refresh();
    redirect("/dashboard/menu/impor");
  }
  const { plan, newCategories } = result;

  // Kategori yang belum ada dibuat dulu, lalu semua menu memakai id-nya.
  const categoryId = new Map<string, string>();
  const { data: existing } = await supabase
    .from("categories")
    .select("id, name, sort")
    .eq("store_id", store.id);
  for (const c of existing ?? [])
    categoryId.set(c.name.trim().toLowerCase(), c.id);
  let nextSort = Math.max(0, ...(existing ?? []).map((c) => c.sort)) + 1;
  for (const name of newCategories) {
    const { data: created } = await supabase
      .from("categories")
      .insert({ store_id: store.id, name, sort: nextSort++ })
      .select("id")
      .single();
    if (created) categoryId.set(name.toLowerCase(), created.id);
  }

  let created = 0;
  let failed = 0;
  for (const item of plan.items) {
    const ok = await saveItem(supabase, store.id, item, categoryId);
    if (ok) created++;
    else failed++;
  }
  // Galat dari berkas sudah ada di pratinjau; di sini hanya gagal simpan yang dihitung lagi.
  const parts = [
    `${created} menu diimpor`,
    plan.skipped.length > 0
      ? `${plan.skipped.length} sudah ada dan dilewati`
      : null,
    plan.errors.length > 0
      ? `${plan.errors.length} baris salah tidak diimpor`
      : null,
    failed > 0 ? `${failed} menu gagal disimpan` : null,
  ].filter(Boolean);
  await flash(`${parts.join(", ")}.`);
  refresh();
  redirect("/dashboard/menu");
}

async function saveItem(
  supabase: OwnerClient,
  storeId: string,
  item: ImportItem,
  categoryId: Map<string, string>,
): Promise<boolean> {
  const category = item.category
    ? (categoryId.get(item.category.toLowerCase()) ?? null)
    : null;

  if (item.kind === "single") {
    const { error } = await supabase.from("products").insert({
      store_id: storeId,
      name: item.name,
      description: item.description,
      base_price: item.price,
      is_active: item.is_active,
      category_id: category,
      photo_path: null,
    });
    return !error;
  }

  // Menu bervarian memakai fungsi yang sama dengan form menu: induk dan varian dalam satu transaksi.
  const { error } = await supabase.rpc("save_product_group", {
    p_product_id: null as unknown as string,
    p_group: {
      store_id: storeId,
      name: item.name,
      description: item.description ?? "",
      photo_path: "",
      is_active: item.is_active,
      variant_label: item.label,
      category_id: category ?? "",
    },
    p_variants: item.variants.map((v) => ({
      variant_name: v.name,
      base_price: v.price,
      photo_path: "",
      is_active: v.is_active,
    })),
  });
  return !error;
}
