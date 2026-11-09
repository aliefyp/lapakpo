import { describe, expect, it } from "vitest";
import { customerSearch, escapeLike, suggestionSearch } from "./customers";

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

describe("customerSearch", () => {
  it("searches numbers by prefix, whichever way they are typed", () => {
    for (const input of ["0812-34", "+62 812 34", "62 81234", "81234"])
      expect(customerSearch(input)).toEqual({ kind: "wa", prefix: "6281234" });
  });

  it("searches everything else as a name, escaping wildcards", () => {
    expect(customerSearch("Rina")).toEqual({ kind: "name", pattern: "%Rina%" });
    expect(customerSearch("Ri_na%")).toEqual({
      kind: "name",
      pattern: "%Ri\\_na\\%%",
    });
  });

  it("ignores blank input", () => {
    expect(customerSearch("")).toBeNull();
    expect(customerSearch("   ")).toBeNull();
  });
});

describe("suggestionSearch", () => {
  it.each(["R", " r ", "0", "08", "+6"])("%j is too short", (input) => {
    expect(suggestionSearch(input)).toBeNull();
  });

  it("starts after two letters or three digits", () => {
    expect(suggestionSearch("Ri")).toEqual({ kind: "name", pattern: "%Ri%" });
    expect(suggestionSearch("081")).toEqual({ kind: "wa", prefix: "6281" });
  });
});
