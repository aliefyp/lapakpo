import { describe, expect, it } from "vitest";
import { parseFirstTouch, readFirstTouch } from "./first-touch";

describe("readFirstTouch", () => {
  it("keeps campaign params, click ids and an outside referrer", () => {
    expect(
      readFirstTouch(
        "?utm_source=ig&utm_campaign=po&fbclid=abc&lain=x",
        "https://l.instagram.com/x",
        "www.lapakpo.com",
      ),
    ).toEqual({
      utm_source: "ig",
      utm_campaign: "po",
      fbclid: "abc",
      referrer: "l.instagram.com",
    });
  });

  it("ignores direct visits and the site's own pages", () => {
    expect(readFirstTouch("", "", "www.lapakpo.com")).toBeNull();
    expect(
      readFirstTouch("", "https://www.lapakpo.com/kredit", "www.lapakpo.com"),
    ).toBeNull();
  });
});

describe("parseFirstTouch", () => {
  it("keeps only known keys and caps long values", () => {
    const touch = parseFirstTouch(
      JSON.stringify({ utm_source: "x".repeat(500), admin: "ya", gclid: 7 }),
    );
    expect(touch).toEqual({ utm_source: "x".repeat(200) });
  });

  it.each([undefined, "", "bukan json", "null", "[1]", '"teks"'])(
    "treats a damaged cookie as empty: %s",
    (raw) => {
      expect(parseFirstTouch(raw)).toEqual({});
    },
  );
});
