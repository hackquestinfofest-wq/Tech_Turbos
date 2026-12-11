import type { Page } from "@playwright/test";

/** Signs in as a staff role in sample mode (the role picker in Profile writes the same value). */
export async function useRole(page: Page, role: "volunteer" | "village_admin" | "super_admin" | "viewer") {
  await page.addInitScript((r) => {
    localStorage.setItem("sl-session", JSON.stringify({ uid: `demo-${r}`, role: r, villageId: "shelwadi", villages: ["shelwadi", "kasarde"], displayName: null }));
  }, role);
}

export const STAFF_SCREENS = [
  "volunteer/",
  "admin/",
  "admin/live-map/",
  "admin/reports/",
  "admin/roads/",
  "admin/villages/",
  "admin/facilities/",
  "admin/volunteers/",
  "admin/alerts/",
  "admin/analytics/",
  "admin/audit/",
  "admin/roles/",
  "signin/",
];
