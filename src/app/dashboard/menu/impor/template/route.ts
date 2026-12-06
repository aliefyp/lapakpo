import { requireOwner } from "@/lib/owner";
import { buildMenuTemplate } from "@/lib/menu-import/workbook";

/** Template impor menu (Excel). Hanya untuk owner yang sudah masuk. */
export async function GET() {
  await requireOwner();
  const body = new Uint8Array(buildMenuTemplate());
  return new Response(body, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": 'attachment; filename="template-menu.xlsx"',
      "Cache-Control": "no-store",
    },
  });
}
