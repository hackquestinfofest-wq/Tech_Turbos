import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { useRole } from "./staff";

test.describe("courier file", () => {
  test.skip(({ viewport }) => viewport?.width !== 390, "spec asks for the 390px phone");

  test("carries a report saved offline to another phone, once", async ({ page, context, browser }) => {
    await page.goto("/en/report/");
    await expect(page.getByRole("heading", { name: "Which road?" })).toBeVisible();
    // Wait until the service worker controls the page, as it would after a first visit.
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise((r) => navigator.serviceWorker.addEventListener("controllerchange", r, { once: true }));
      }
    });
    await context.setOffline(true);
    await page.getByRole("button", { name: /River bridge road/ }).click();
    await page.getByRole("button", { name: "Road blocked" }).click();
    await page.getByRole("button", { name: "Send report" }).click();
    await expect(page.getByText("Saved on phone").first()).toBeVisible();

    // Phone A, still offline: save the waiting report to a file.
    await page.getByRole("link", { name: "Profile" }).first().click();
    const courier = page.getByTestId("courier");
    const [download] = await Promise.all([page.waitForEvent("download"), courier.getByRole("button", { name: "Save 1 report to file" }).click()]);
    expect(download.suggestedFilename()).toMatch(/^saarthilink-reports-\d{8}-\d{4}\.json$/);
    await expect(courier.getByRole("status")).toHaveText(/1 report saved to a file\./);
    await expect(page.getByTestId("pending-count")).toHaveText("1 report waiting to send");
    const file = await readFile((await download.path())!, "utf8");
    expect(JSON.parse(file)).toMatchObject({ format: "saarthilink-bundle", entries: [{ kind: "report" }] });

    // Phone B, with signal: open the file.
    const other = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const phoneB = await other.newPage();
    await phoneB.goto("/en/profile/");
    const input = phoneB.getByTestId("courier").locator('input[type="file"]');
    await input.setInputFiles({ name: download.suggestedFilename(), mimeType: "application/json", buffer: Buffer.from(file) });
    await expect(phoneB.getByTestId("courier").getByRole("status")).toHaveText("1 report added.");

    // Opening the same file again adds nothing.
    await input.setInputFiles({ name: "again.json", mimeType: "application/json", buffer: Buffer.from(file) });
    await expect(phoneB.getByTestId("courier").getByRole("status")).toHaveText("0 reports added. 1 was already on this phone or could not be used.");

    // A file that is not a reports file gets a plain message, no technical detail.
    await input.setInputFiles({ name: "photo.json", mimeType: "application/json", buffer: Buffer.from("{not json") });
    await expect(phoneB.getByText("This file could not be read. Ask the responder to export it again.")).toBeVisible();
    await other.close();
    await context.setOffline(false);
  });

  test("admins see changes that arrived after a newer check", async ({ page }) => {
    await useRole(page, "village_admin");
    await page.goto("/en/admin/reports/");
    const late = page.getByTestId("late-changes");
    await expect(late.getByRole("heading", { name: "Changes that arrived late" })).toBeVisible();
    await expect(late.getByText("Kasarde ghat road")).toBeVisible();
  });
});
