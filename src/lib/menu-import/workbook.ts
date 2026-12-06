import "server-only";
import * as XLSX from "xlsx";
import type { ImportRow } from "@/lib/menu-import/parse";

/** Kolom yang dikenali; nama di Excel boleh memakai salah satu alias (huruf kecil, tanpa perhatian pada spasi). */
const COLUMNS: [keyof Omit<ImportRow, "row">, string[]][] = [
  ["name", ["nama", "nama menu", "name"]],
  ["category", ["kategori", "category"]],
  ["description", ["deskripsi", "description"]],
  ["price", ["harga", "harga jual", "price"]],
  ["variant", ["varian", "nama varian", "variant"]],
  ["label", ["label varian", "label", "jenis varian"]],
  ["visible", ["tampil", "aktif", "active"]],
];

export const TEMPLATE_HEADERS = [
  "nama",
  "kategori",
  "deskripsi",
  "harga",
  "varian",
  "label varian",
  "tampil",
];

export const TEMPLATE_ROWS: (string | number)[][] = [
  [
    "Risoles Mayo (isi 10)",
    "Gorengan",
    "Frozen, tinggal goreng.",
    45000,
    "",
    "",
    "ya",
  ],
  [
    "Kaos Polos",
    "Pakaian",
    "Bahan katun combed 30s.",
    85000,
    "S",
    "Ukuran",
    "ya",
  ],
  [
    "Kaos Polos",
    "Pakaian",
    "Bahan katun combed 30s.",
    90000,
    "M",
    "Ukuran",
    "ya",
  ],
  [
    "Kaos Polos",
    "Pakaian",
    "Bahan katun combed 30s.",
    95000,
    "L",
    "Ukuran",
    "tidak",
  ],
];

const GUIDE: string[][] = [
  ["Cara mengisi daftar menu"],
  [""],
  ["1. Isi sheet Menu. Satu baris untuk satu menu."],
  [
    "2. Menu bervarian (mis. ukuran S, M, L): buat satu baris per varian, dengan nama menu yang sama.",
  ],
  ["   Isi kolom varian dan label varian. Harga boleh berbeda di tiap varian."],
  [
    "3. Kolom kategori boleh kosong. Kategori yang belum ada akan dibuat otomatis.",
  ],
  ["4. Kolom tampil: isi 'ya' atau 'tidak'. Kosong berarti ya."],
  [
    "5. Foto menu tidak bisa diimpor. Tambahkan foto lewat Ubah menu setelah impor.",
  ],
  ["6. Menu yang namanya sudah ada di toko akan dilewati dan diberi tahu."],
  [
    "7. Baris yang salah tidak diimpor; pesan kesalahannya tampil sebelum Anda mengimpor.",
  ],
];

/** Berkas Excel berisi template dan petunjuk, siap diunduh. */
export function buildMenuTemplate(): Buffer {
  const wb = XLSX.utils.book_new();
  const menu = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS, ...TEMPLATE_ROWS]);
  menu["!cols"] = [28, 18, 34, 12, 10, 14, 10].map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(wb, menu, "Menu");
  const guide = XLSX.utils.aoa_to_sheet(GUIDE);
  guide["!cols"] = [{ wch: 96 }];
  XLSX.utils.book_append_sheet(wb, guide, "Petunjuk");
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

const canonical = (header: string) => {
  const h = header.trim().toLowerCase().replace(/\s+/g, " ");
  for (const [field, aliases] of COLUMNS) if (aliases.includes(h)) return field;
  return null;
};

/** Baca sheet pertama (atau "Menu") menjadi baris ber-kolom baku. Baris judul bernomor 1. */
export function readMenuWorkbook(buffer: ArrayBuffer | Buffer): {
  rows: ImportRow[];
  missing: string[];
} {
  const wb = XLSX.read(buffer, { type: "buffer", cellDates: false });
  const sheet = wb.Sheets["Menu"] ?? wb.Sheets[wb.SheetNames[0]];
  if (!sheet) return { rows: [], missing: ["nama"] };
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: "",
    blankrows: true,
  });
  const [headerRow = [], ...body] = matrix;
  const columns = headerRow.map((h) => canonical(String(h ?? "")));
  const found = new Set<string>(
    columns.filter((c): c is NonNullable<typeof c> => !!c),
  );
  const missing = ["name", "price"]
    .filter((f) => !found.has(f))
    .map((f) => (f === "name" ? "nama" : "harga"));

  const rows: ImportRow[] = body.map((cells, i) => {
    const row: ImportRow = {
      row: i + 2,
      name: "",
      category: "",
      description: "",
      price: "",
      variant: "",
      label: "",
      visible: "",
    };
    columns.forEach((field, c) => {
      if (!field) return;
      const raw = cells[c];
      // Angka dari sel (mis. 45000) dan teks ("45.000") diperlakukan sama.
      row[field] =
        typeof raw === "number"
          ? String(Math.round(raw))
          : String(raw ?? "").trim();
    });
    return row;
  });
  return { rows, missing };
}
