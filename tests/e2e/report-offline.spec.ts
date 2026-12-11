import { expect, test } from "@playwright/test";

test.describe("report a road", () => {
  test.skip(({ viewport }) => viewport?.width !== 390, "spec asks for the 390px phone");

  test("is queued on the phone when offline and sent when back online", async ({ page, context }) => {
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
    await expect(page.locator("header [data-network=offline]")).toBeVisible();

    // 3 taps on the Report screen: road, status, send
    await page.getByRole("button", { name: /River bridge road/ }).click();
    await page.getByRole("button", { name: "Blocked" }).click();
    await page.getByRole("button", { name: "Send report" }).click();

    await expect(page.getByText("Thank you. Your report is saved and will be shared when we connect.")).toBeVisible();
    const mine = page.getByTestId("my-report").first();
    await expect(mine.getByText("Saved on phone")).toBeVisible();

    // The report survives a reload while offline (it is in IndexedDB).
    await page.goto("/en/profile/");
    await expect(page.getByTestId("pending-count")).toHaveText("1 report waiting to send");

    await context.setOffline(false);
    await expect(page.locator("header [data-network=online]")).toBeVisible();
    await expect(page.getByTestId("pending-count")).toHaveText("All reports sent", { timeout: 15_000 });
  });
});
