import { expect, test } from "@playwright/test";

/** The test build points the assistant at /__test/assistant; each test answers it here. */
const ENDPOINT = "**/__test/assistant";

test.describe("assistant", () => {
  test.skip(({ viewport }) => viewport?.width !== 390, "spec asks for the 390px phone");

  test("answers a suggested question in one tap and shows when it was checked", async ({ page }) => {
    let body: Record<string, unknown> = {};
    await page.route(ENDPOINT, async (route) => {
      body = route.request().postDataJSON();
      await route.fulfill({
        json: { kind: "answer", text: "Shel Primary Health Centre is 3 km away. The Kasarde road to it is open.", checkedAt: Date.now() - 3 * 60_000, tools: ["find_nearby_places"] },
      });
    });
    await page.goto("/en/assistant/");
    await page.getByRole("button", { name: "Nearby clinics" }).click();
    await expect(page.getByText("Shel Primary Health Centre is 3 km away.", { exact: false })).toBeVisible();
    await expect(page.getByTestId("last-checked")).toHaveText("Information last checked 3 minutes ago");
    expect(body).toMatchObject({ question: "Nearby clinics", locale: "en", villageId: "shelwadi" });
    expect(JSON.stringify(body)).not.toMatch(/key/i);
  });

  test("refuses when the tools return no data", async ({ page }) => {
    await page.route(ENDPOINT, (route) => route.fulfill({ json: { kind: "noData" } }));
    await page.goto("/en/assistant/");
    await page.getByLabel("Your question", { exact: true }).fill("Is the road to the moon open?");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText("I do not have checked information about this yet.", { exact: false })).toBeVisible();
    await expect(page.getByTestId("last-checked")).toHaveCount(0);
  });

  test("never shows server error details", async ({ page }) => {
    await page.route(ENDPOINT, (route) => route.fulfill({ status: 500, body: "TypeError: Cannot read properties of undefined at tools.ts:42" }));
    await page.goto("/en/assistant/");
    await page.getByRole("button", { name: "Is school open?" }).click();
    await expect(page.locator("[data-state=offline]")).toBeVisible();
    await expect(page.getByText(/TypeError|tools\.ts|500/)).toHaveCount(0);
  });

  test("offline: 108 and 112 first for an emergency, then the nearest saved places", async ({ page, context }) => {
    await page.goto("/en/assistant/");
    await expect(page.getByRole("heading", { name: "Assistant" })).toBeVisible();
    await context.setOffline(true);
    await page.getByLabel("Your question", { exact: true }).fill("Accident on the bridge road");
    await page.getByRole("button", { name: "Send" }).click();
    const message = page.getByTestId("bot-message");
    await expect(message.getByRole("link", { name: "Ambulance 108" })).toHaveAttribute("href", "tel:108");
    await expect(message.getByRole("link", { name: "Emergency 112" })).toHaveAttribute("href", "tel:112");
    await expect(message.getByText("Nearest saved places")).toBeVisible();
    await context.setOffline(false);
  });
});
