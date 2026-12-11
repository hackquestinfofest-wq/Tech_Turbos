import { expect, test } from "@playwright/test";
import { useRole } from "./staff";

test.describe("staff on a phone", () => {
  test.skip(({ viewport }) => viewport?.width !== 390, "phone flow runs on the 390px project");

  test("an admin resolves a blocked road from the More sheet", async ({ page }) => {
    await useRole(page, "village_admin");
    await page.goto("/en/");
    await page.getByRole("button", { name: "More" }).click();
    await page.getByRole("dialog").getByRole("link", { name: "Reports" }).click();
    await expect(page.locator("main h1")).toHaveText("Reports");

    const card = page.getByTestId("report-group").filter({ hasText: "River bridge road" });
    await card.getByRole("button", { name: "Mark open" }).click();
    await expect(page.getByRole("status").filter({ hasText: "River bridge road marked Open." })).toBeVisible();
    await expect(card).toHaveCount(0);

    // The change is in the audit log with who, what and when.
    await page.goto("/en/admin/audit/");
    await expect(page.getByText(/Status changed: River bridge road: .* → Open/)).toBeVisible();
  });

  test("an admin dismisses a spam report after one confirmation", async ({ page }) => {
    await useRole(page, "village_admin");
    await page.goto("/en/admin/reports/");
    const card = page.getByTestId("report-group").filter({ hasText: "River bridge road" });
    const dismiss = card.getByRole("button", { name: "Dismiss as spam" });
    await expect(dismiss.first()).toBeVisible();
    const before = await dismiss.count();
    await dismiss.first().click();
    await page.getByRole("dialog").getByRole("button", { name: "Yes, continue" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Report dismissed as spam." })).toBeVisible();
    await expect(dismiss).toHaveCount(before - 1);
  });

  test("a responder's open check waits for panchayat approval", async ({ page }) => {
    await useRole(page, "volunteer");
    await page.goto("/en/volunteer/");
    const card = page.getByTestId("verify-card").filter({ hasText: "River bridge road" });
    await card.getByRole("button", { name: "Confirm open" }).click();
    await expect(page.getByRole("status").filter({ hasText: "The panchayat will approve the road as open." })).toBeVisible();
    await expect(card).toHaveCount(0);

    // Residents do not see it as open until an admin approves it.
    await page.goto("/en/report/");
    await expect(page.getByRole("button", { name: /River bridge road/ }).locator("[data-status]")).not.toHaveAttribute("data-status", "open");

    await useRole(page, "village_admin");
    await page.goto("/en/admin/reports/");
    const pending = page.getByTestId("pending-opens").getByRole("listitem").filter({ hasText: "River bridge road" });
    await pending.getByRole("button", { name: "Approve open" }).click();
    await page.goto("/en/report/");
    await expect(page.getByRole("button", { name: /River bridge road/ }).locator("[data-status]")).toHaveAttribute("data-status", "open");
  });
});
