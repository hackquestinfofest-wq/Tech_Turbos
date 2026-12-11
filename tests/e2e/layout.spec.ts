import { expect, test } from "@playwright/test";

const SCREENS = ["", "map/", "report/", "routes/", "assistant/", "alerts/", "profile/"];

for (const locale of ["en", "hi", "mr", "kok"]) {
  test(`no horizontal scroll on resident screens (${locale})`, async ({ page }) => {
    for (const screen of SCREENS) {
      await page.goto(`/${locale}/${screen}`);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `/${locale}/${screen}`).toBeLessThanOrEqual(0);
    }
  });
}

test("phones get the bottom bar, larger screens the drawer", async ({ page, viewport }) => {
  await page.goto("/en/");
  const bottom = page.getByRole("navigation", { name: "Main menu" }).filter({ has: page.getByText("Ask") });
  if ((viewport?.width ?? 0) < 768) await expect(bottom).toBeVisible();
  else await expect(bottom).toBeHidden();
});
