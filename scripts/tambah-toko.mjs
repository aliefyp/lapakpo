#!/usr/bin/env node
// Mendaftarkan owner + toko baru secara manual (MVP belum punya pendaftaran mandiri).
//
//   SUPABASE_URL=... SUPABASE_SECRET_KEY=... node scripts/tambah-toko.mjs \
//     --email bunda@contoh.com --nama "Dapur Bunda" --slug dapur-bunda --wa 081234567890
//
// Mencetak kata sandi sementara; minta owner menggantinya setelah masuk pertama kali.
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { createClient } from "@supabase/supabase-js";

const { values: args } = parseArgs({
  options: {
    email: { type: "string" },
    nama: { type: "string" },
    slug: { type: "string" },
    wa: { type: "string" },
    alamat: { type: "string" },
    zona: { type: "string", default: "Asia/Jakarta" },
  },
});

function fail(message) {
  console.error(`Gagal: ${message}`);
  process.exit(1);
}

const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;
if (!url || !key) fail("set SUPABASE_URL dan SUPABASE_SECRET_KEY.");
if (!args.email || !args.nama || !args.slug || !args.wa) fail("wajib: --email --nama --slug --wa");
if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(args.slug) || args.slug.length < 3) fail("slug: huruf kecil, angka, tanda hubung.");

let wa = args.wa.replace(/\D/g, "");
if (wa.startsWith("0")) wa = `62${wa.slice(1)}`;
else if (wa.startsWith("8")) wa = `62${wa}`;
if (!/^62\d{8,13}$/.test(wa)) fail("nomor WhatsApp tidak valid.");

const db = createClient(url, key, { auth: { persistSession: false } });
const password = randomBytes(9).toString("base64url");

const { data: created, error: userError } = await db.auth.admin.createUser({
  email: args.email,
  password,
  email_confirm: true,
});
if (userError) fail(`membuat akun: ${userError.message}`);

const { error: storeError } = await db.from("stores").insert({
  owner_id: created.user.id,
  name: args.nama,
  slug: args.slug,
  wa_number: wa,
  pickup_address: args.alamat ?? null,
  timezone: args.zona,
});
if (storeError) {
  await db.auth.admin.deleteUser(created.user.id);
  fail(`membuat toko: ${storeError.message}`);
}

console.log(`Toko "${args.nama}" siap.
  Link toko : /${args.slug}
  Masuk     : /masuk
  Email     : ${args.email}
  Sandi     : ${password}  (sementara)`);
