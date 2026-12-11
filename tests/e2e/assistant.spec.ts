import { expect, test } from "@playwright/test";

/** The test build points the online extra at /__test/assistant; each test answers it here. */
const ENDPOINT = "**/__test/assistant";

test.describe("ask", () => {
  test.skip(({ viewport }) => viewport?.width !== 390, "spec asks for the 390px phone");

  test("offline: fixed questions answer from the phone, 108 and 112 first for emergencies", async ({ page, context }) => {
    await page.goto("/en/assistant/");
    await expect(page.getByRole("heading", { name: "Ask", exact: true })).toBeVisible();
    await context.setOffline(true);
    await expect(page.getByTestId("online-extra-ask")).toHaveCount(0);
    await page.getByRole("button", { name: "Can I reach a clinic?" }).click();
    await expect(page.getByTestId("local-answer")).toContainText("Shel Primary Health Centre");
    await expect(page.getByTestId("local-answer")).not.toContainText(/\bsafe\b/i);
    await page.getByRole("button", { name: "Emergency help" }).click();
    await expect(page.getByRole("link", { name: "Ambulance 108" })).toHaveAttribute("href", "tel:108");
    await expect(page.getByRole("link", { name: "Emergency 112" })).toHaveAttribute("href", "tel:112");
    await context.setOffline(false);
  });

  test("online extra: a typed question shows when it was checked", async ({ page }) => {
    let body: Record<string, unknown> = {};
    await page.route(ENDPOINT, async (route) => {
      body = route.request().postDataJSON();
      await route.fulfill({
        json: { kind: "answer", text: "Shel Primary Health Centre is 3 km away. The Kasarde road to it is open.", checkedAt: Date.now() - 3 * 60_000, tools: ["find_nearby_places"] },
      });
    });
    await page.goto("/en/assistant/");
    await expect(page.getByTestId("online-extra-ask")).toContainText("Online extra");
    await page.getByLabel("Your question", { exact: true }).fill("Nearby clinics");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText("Shel Primary Health Centre is 3 km away.", { exact: false })).toBeVisible();
    await expect(page.getByTestId("last-checked")).toHaveText("Information last checked 3 minutes ago");
    expect(body).toMatchObject({ question: "Nearby clinics", locale: "en", villageId: "shelwadi" });
    expect(JSON.stringify(body)).not.toMatch(/key/i);
  });

  test("online extra: never shows server error details", async ({ page }) => {
    await page.route(ENDPOINT, (route) => route.fulfill({ status: 500, body: "TypeError: Cannot read properties of undefined at tools.ts:42" }));
    await page.goto("/en/assistant/");
    await page.getByLabel("Your question", { exact: true }).fill("Is school open?");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.locator("[data-state=offline]")).toBeVisible();
    await expect(page.getByText(/TypeError|tools\.ts|500/)).toHaveCount(0);
  });
});
