import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Attribution, BITBAKI_URL, LAPAKPO_URL } from "./attribution";

describe("Attribution", () => {
  it("links to bitbaki.com", () => {
    const html = renderToStaticMarkup(<Attribution />);
    expect(html).toContain(`href="${BITBAKI_URL}"`);
    expect(html).toContain("bitbaki.com");
  });

  it("links Lapak PO to the landing page", () => {
    const html = renderToStaticMarkup(<Attribution />);
    expect(html).toContain(`href="${LAPAKPO_URL}"`);
  });
});
