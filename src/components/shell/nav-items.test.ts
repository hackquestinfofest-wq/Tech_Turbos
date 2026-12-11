import { describe, expect, it } from "vitest";
import { itemsForRole, moreItemsForRole, isActive } from "./nav-items";

describe("navigation by role", () => {
  it("residents see no staff screens", () => {
    const hrefs = itemsForRole("resident").map((i) => i.href);
    expect(hrefs).toContain("/report");
    expect(hrefs.some((h) => h.startsWith("/admin") || h === "/volunteer")).toBe(false);
  });

  it("volunteers get the verification queue in More", () => {
    expect(moreItemsForRole("volunteer").map((i) => i.href)).toContain("/volunteer");
  });

  it("village admins get admin screens but not role management", () => {
    const hrefs = itemsForRole("village_admin").map((i) => i.href);
    expect(hrefs).toContain("/admin/reports");
    expect(hrefs).not.toContain("/admin/roles");
  });

  it("the More sheet never repeats bottom-bar items", () => {
    const more = moreItemsForRole("super_admin").map((i) => i.href);
    for (const h of ["/", "/assistant", "/report", "/alerts"]) expect(more).not.toContain(h);
  });

  it("matches nested admin paths without making Dashboard active everywhere", () => {
    expect(isActive("/admin/reports", "/admin/reports")).toBe(true);
    expect(isActive("/admin/reports", "/admin")).toBe(false);
  });
});
