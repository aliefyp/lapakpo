import { describe, expect, it } from "vitest";
import {
  addLine,
  capItem,
  dropAddon,
  itemQty,
  lineKey,
  orderItems,
  pruneCart,
  resolveLines,
} from "./lines";

describe("cart lines", () => {
  it("keys lines by menu and sorted add-ons", () => {
    expect(lineKey("dimsum")).toBe("dimsum");
    expect(lineKey("dimsum", ["mentai", "keju"])).toBe(
      lineKey("dimsum", ["keju", "mentai", "keju"]),
    );
  });

  it("merges the same combination and keeps different ones apart", () => {
    let cart = addLine({}, "dimsum", ["mentai"], 1);
    cart = addLine(cart, "dimsum", ["mentai"], 1);
    cart = addLine(cart, "dimsum", [], 1);
    expect(Object.keys(cart)).toHaveLength(2);
    expect(itemQty(cart, "dimsum")).toBe(3);
    expect(orderItems(cart)).toEqual([
      { po_item_id: "dimsum", qty: 2, addon_ids: ["mentai"] },
      { po_item_id: "dimsum", qty: 1, addon_ids: [] },
    ]);
  });

  it("reads an old cart without add-ons", () => {
    expect(orderItems({ dimsum: 2 })).toEqual([
      { po_item_id: "dimsum", qty: 2, addon_ids: [] },
    ]);
  });

  it("caps a menu to its remaining quota across lines", () => {
    const cart = { [lineKey("d", ["m"])]: 2, d: 2, x: 1 };
    const capped = capItem(cart, "d", 3);
    expect(itemQty(capped, "d")).toBe(3);
    expect(capped.x).toBe(1);
  });

  it("drops an unavailable add-on but keeps the portions", () => {
    const cart = { [lineKey("d", ["m", "k"])]: 2, d: 1 };
    const next = dropAddon(cart, "d", "m");
    expect(next).toEqual({ [lineKey("d", ["k"])]: 2, d: 1 });
    expect(dropAddon({ [lineKey("d", ["m"])]: 2, d: 1 }, "d", "m")).toEqual({
      d: 3,
    });
  });

  it("resolves add-ons and counts the ones no longer offered", () => {
    const items = [
      {
        id: "d",
        price: 25000,
        addons: [{ id: "m", name: "Mentai", price: 5000 }],
      },
    ];
    const [line] = resolveLines({ [lineKey("d", ["m", "gone"])]: 1 }, items);
    expect(line.addons.map((a) => a.name)).toEqual(["Mentai"]);
    expect(line.missing).toBe(1);
  });

  it("drops lines whose menu is no longer in the PO", () => {
    const cart = { d: 1, [lineKey("d", ["m"])]: 2, gone: 3 };
    expect(pruneCart(cart, ["d"])).toEqual({ d: 1, [lineKey("d", ["m"])]: 2 });
  });
});
