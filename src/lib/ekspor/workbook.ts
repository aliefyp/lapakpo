import "server-only";
import * as XLSX from "xlsx";
import type { Sheet } from "@/lib/domain/ekspor";

/** Tulis sheet ekspor ke berkas .xlsx: angka tetap angka (bisa dijumlah), rupiah berformat ribuan. */
export function buildWorkbook(sheets: Sheet[]): Buffer {
  const book = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const ws = XLSX.utils.aoa_to_sheet([
      sheet.columns.map((c) => c.header),
      ...sheet.rows,
    ]);
    ws["!cols"] = sheet.columns.map((c) => ({ wch: c.width }));
    const range = XLSX.utils.decode_range(ws["!ref"] ?? "A1");
    ws["!autofilter"] = { ref: XLSX.utils.encode_range(range) };
    sheet.columns.forEach((column, c) => {
      if (!column.money) return;
      for (let r = 1; r <= range.e.r; r++) {
        const cell = ws[XLSX.utils.encode_cell({ r, c })];
        if (cell?.t === "n") cell.z = "#,##0";
      }
    });
    XLSX.utils.book_append_sheet(book, ws, sheet.name);
  }
  return XLSX.write(book, { type: "buffer", bookType: "xlsx" }) as Buffer;
}
