import { describe, expect, it } from "vitest";
import { escapeLike } from "./customers";

describe("escapeLike", () => {
  it("leaves plain text alone", () => {
    expect(escapeLike("Rina Sari")).toBe("Rina Sari");
  });

  it.each([
    ["100%", "100\\%"],
    ["a_b", "a\\_b"],
    ["a\\b", "a\\\\b"],
    ["%_%", "\\%\\_\\%"],
  ])("%s → %s", (input, expected) => {
    expect(escapeLike(input)).toBe(expected);
  });
});
