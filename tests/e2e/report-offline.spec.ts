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
    // Nothing is waiting yet, so the pill still says everything reached the hub.
    await expect(page.locator("header [data-network=hub]")).toBeVisible();

    // 3 taps on the Report screen: road, status, send
    await page.getByRole("button", { name: /River bridge road/ }).click();
    await page.getByRole("button", { name: "Road blocked" }).click();
    await page.getByRole("button", { name: "Send report" }).click();

    await expect(page.getByText("Saved on your phone. It will reach the panchayat when phones meet or reach the hub.")).toBeVisible();
    const mine = page.getByTestId("my-report").first();
    await expect(mine.getByText("Saved on phone")).toBeVisible();
    await expect(page.locator("header [data-network=offline]")).toBeVisible();

    // The report survives a reload while offline (it is in IndexedDB).
    await page.goto("/en/profile/");
    await expect(page.getByTestId("pending-count")).toHaveText("1 report waiting to send");

    await context.setOffline(false);
    await expect(page.locator("header [data-network=hub]")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("pending-count")).toHaveText("All reports sent", { timeout: 15_000 });
  });
});
