import { describe, expect, it } from "vitest";
import { maxSelectable, remainingByItem } from "./quota";

describe("quota", () => {
  it("computes remaining per item, never below zero", () => {
    const remaining = remainingByItem(
      [
        { id: "a", quota_per_date: 10 },
        { id: "b", quota_per_date: 3 },
        { id: "c", quota_per_date: null },
      ],
      [
        { po_item_id: "a", used: 4 },
        { po_item_id: "b", used: 5 },
      ],
    );
    expect(remaining.get("a")).toBe(6);
    expect(remaining.get("b")).toBe(0);
    expect(remaining.get("c")).toBeNull();
  });

  it("caps selectable quantity", () => {
    expect(maxSelectable(null)).toBe(99);
    expect(maxSelectable(4)).toBe(4);
    expect(maxSelectable(500)).toBe(99);
  });
});
