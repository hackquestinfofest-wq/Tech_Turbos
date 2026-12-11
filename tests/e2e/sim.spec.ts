import { expect, test, type Page } from "@playwright/test";

/** Simulation: SOS with GPS, safe places, danger zones, control room. */

const practice = async (page: Page) => {
  await page.goto("/en/sos/");
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem("sl-sim-practice", "1");
  });
  await page.reload();
};

const hold = async (page: Page, ms: number) => {
  const box = (await page.getByTestId("sos-hold").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(ms);
  await page.mouse.up();
};

// Words that must never reach a screen: error codes, stack traces, raw exceptions.
const TECHNICAL = /TypeError|ReferenceError|Exception|stack|undefined|NaN|\bnull\b|ECONN|status \d{3}|HTTP \d{3}|at \w+ \(/;

test.describe("simulation", () => {
  test.skip(({ viewport }) => viewport?.width !== 360 && viewport?.width !== 1440, "phone 360 and desktop only");

  test("SOS needs a 3-second hold", async ({ page }) => {
    await practice(page);
    await hold(page, 1200);
    await page.waitForTimeout(500);
    await expect(page.getByTestId("sos-status")).toHaveCount(0);
    await hold(page, 3400);
    await expect(page.getByTestId("sos-status")).toContainText("Sent by LoRa radio to the village hub");
  });

  test("the control room sees the SOS and the phone gets roads back", async ({ page, context }) => {
    await practice(page);
    await hold(page, 3400);
    const id = (await page.getByTestId("sos-status").innerText()).match(/SOS number: (\w+)/)![1];

    const control = await context.newPage();
    await control.goto("/en/control/");
    const row = control.getByTestId("sos-queue").getByRole("button", { name: new RegExp(`SOS ${id}`) });
    await expect(row).toContainText("Practice");
    await expect(row).toContainText("15.535000, 74.142000");
    await row.click();
    await expect(control.getByTestId("control-routes").getByRole("listitem")).toHaveCount(3, { timeout: 20_000 });
    await control.getByRole("button", { name: "Send these roads to the person" }).click();
    await expect(control.getByTestId("reply-sent")).toBeVisible();

    await expect(page.getByTestId("control-reply")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId("control-reply").getByTestId("route-list").getByRole("listitem")).toHaveCount(3);
  });

  test("works with the network off after the first visit", async ({ page, context }) => {
    await practice(page);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise((r) => navigator.serviceWorker.addEventListener("controllerchange", r, { once: true }));
      }
    });
    // Let the service worker finish caching the map pack.
    await page.waitForFunction(async () => (await caches.keys()).length > 0 && !!(await caches.match("/packs/goa/roads.json", { ignoreSearch: true })), null, { timeout: 30_000 });
    await context.setOffline(true);
    for (const path of ["/en/safe/", "/en/zones/", "/en/sos/"]) {
      await page.goto(path);
      await expect(page.getByTestId("data-age")).toBeVisible({ timeout: 20_000 });
    }
    await page.goto("/en/safe/");
    await expect(page.getByTestId("route-list").getByRole("listitem").first()).toBeVisible({ timeout: 20_000 });
    await context.setOffline(false);
  });

  test("danger zones show source, date and review status", async ({ page }) => {
    await practice(page);
    await page.goto("/en/zones/");
    const first = page.getByTestId("zone-list").getByRole("listitem").first();
    await expect(first).toContainText("Source: sample data");
    await expect(first).toContainText("Not yet reviewed");
    await expect(page.getByTestId("zone-warning")).toBeVisible();
    await expect(page.locator("body")).not.toContainText(/(this|the|your) (road|route) is safe|safe to (use|travel|cross)/i);
  });

  test("no technical text on any screen", async ({ page }) => {
    await practice(page);
    for (const path of ["/en/sos/", "/en/safe/", "/en/zones/", "/en/control/"]) {
      await page.goto(path);
      await page.waitForTimeout(2500);
      expect(await page.locator("main").innerText(), path).not.toMatch(TECHNICAL);
    }
  });

  test("fits the screen without sideways scrolling", async ({ page }) => {
    await practice(page);
    for (const path of ["/en/sos/", "/en/safe/", "/en/zones/", "/en/control/", "/kok/sos/"]) {
      await page.goto(path);
      await page.waitForTimeout(1000);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(extra, path).toBeLessThanOrEqual(0);
    }
  });
});
