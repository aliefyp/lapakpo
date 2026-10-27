import { describe, expect, it } from "vitest";
import { groupByCategory } from "./categories";

const ori = { id: "ori", name: "Dimsum Ori", description: null, sort: 1 };
const keju = { id: "keju", name: "Dimsum Keju", description: null, sort: 2 };

describe("kategori", () => {
  it("groups menus by category order and keeps uncategorised ones last", () => {
    const items = [
      { id: "1", categoryId: "keju" },
      { id: "2", categoryId: null },
      { id: "3", categoryId: "ori" },
      { id: "4", categoryId: "ori" },
      { id: "5", categoryId: "hilang" },
    ];
    const groups = groupByCategory(items, [
      keju,
      ori,
      { ...ori, id: "kosong", sort: 0 },
    ]);
    expect(groups.map((g) => g.category?.id ?? null)).toEqual([
      "ori",
      "keju",
      null,
    ]);
    expect(groups[0].items.map((i) => i.id)).toEqual(["3", "4"]);
    expect(groups[2].items.map((i) => i.id)).toEqual(["2", "5"]);
  });
});
