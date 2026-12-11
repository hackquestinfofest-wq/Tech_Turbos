import { expect, test } from "@playwright/test";
import { STAFF_SCREENS, useRole } from "./staff";

for (const locale of ["en", "hi", "mr", "kok"]) {
  test(`staff screens fit the screen and open for a super admin (${locale})`, async ({ page }) => {
    await useRole(page, "super_admin");
    for (const screen of STAFF_SCREENS) {
      await page.goto(`/${locale}/${screen}`);
      await expect(page.locator("main h1"), `/${locale}/${screen}`).toBeVisible();
      await expect(page.getByTestId("staff-gate")).toHaveCount(0);
      await page.waitForLoadState("networkidle");
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `/${locale}/${screen}`).toBeLessThanOrEqual(0);
    }
  });
}

test("residents see a sign-in prompt instead of admin screens", async ({ page }) => {
  await page.goto("/en/admin/reports/");
  await expect(page.getByTestId("staff-gate")).toBeVisible();
  await expect(page.getByTestId("report-group")).toHaveCount(0);
});

test("village admins cannot open the roles screen", async ({ page }) => {
  await useRole(page, "village_admin");
  await page.goto("/en/admin/roles/");
  await expect(page.getByTestId("staff-gate")).toBeVisible();
});
