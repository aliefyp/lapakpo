import { expect, test } from "@playwright/test";

test("home shows bitbaki attribution", async ({ page }) => {
  await page.goto("/");
  const link = page.getByRole("link", { name: "bitbaki.com" });
  await expect(link).toHaveAttribute("href", "https://bitbaki.com");
});
