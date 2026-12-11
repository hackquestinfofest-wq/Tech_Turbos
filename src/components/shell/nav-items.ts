import {
  Bell, BellRing, Building2, ChartColumn, ClipboardCheck, History, Hospital, House, Inbox,
  LayoutDashboard, Map, MapPinned, MessageCircle, Plus, Route, ShieldCheck, Siren, User, Users, Waypoints,
  type LucideIcon,
} from "@/components/icons";
import type { Role } from "@/lib/types";

export interface NavItem {
  href: string;
  /** Key under the "nav" messages namespace */
  label: string;
  icon: LucideIcon;
  roles: Role[] | "all";
}

const STAFF: Role[] = ["volunteer", "village_admin", "super_admin"];
const ADMINS: Role[] = ["village_admin", "super_admin"];
const DASH: Role[] = ["village_admin", "super_admin", "viewer"];

/** Everything a role can reach. Sidebar shows all; the bottom bar shows the primary set. */
export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "home", icon: House, roles: "all" },
  { href: "/report", label: "report", icon: Plus, roles: "all" },
  { href: "/assistant", label: "assistant", icon: MessageCircle, roles: "all" },
  { href: "/alerts", label: "alerts", icon: Bell, roles: "all" },
  { href: "/map", label: "map", icon: Map, roles: "all" },
  { href: "/routes", label: "routes", icon: Route, roles: "all" },
  { href: "/volunteer", label: "verify", icon: ClipboardCheck, roles: STAFF },
  { href: "/control", label: "controlRoom", icon: Siren, roles: STAFF },
  { href: "/admin", label: "dashboard", icon: LayoutDashboard, roles: DASH },
  { href: "/admin/live-map", label: "liveMap", icon: MapPinned, roles: DASH },
  { href: "/admin/reports", label: "reportsQueue", icon: Inbox, roles: ADMINS },
  { href: "/admin/roads", label: "roads", icon: Waypoints, roles: DASH },
  { href: "/admin/villages", label: "villages", icon: Building2, roles: ADMINS },
  { href: "/admin/facilities", label: "facilities", icon: Hospital, roles: ADMINS },
  { href: "/admin/volunteers", label: "volunteers", icon: Users, roles: ADMINS },
  { href: "/admin/alerts", label: "alertRules", icon: BellRing, roles: ADMINS },
  { href: "/admin/analytics", label: "analytics", icon: ChartColumn, roles: ADMINS },
  { href: "/admin/audit", label: "audit", icon: History, roles: ADMINS },
  { href: "/admin/roles", label: "roles", icon: ShieldCheck, roles: ["super_admin"] },
  { href: "/profile", label: "profile", icon: User, roles: "all" },
];

/** Bottom bar on phones: Home, Assistant, Report (centre FAB), Alerts + fifth slot. */
export const BOTTOM_PRIMARY = ["/", "/assistant", "/report", "/alerts"];

export function itemsForRole(role: Role) {
  return NAV_ITEMS.filter((i) => i.roles === "all" || i.roles.includes(role));
}

/** Items that go in the phone "More" sheet: everything not in the bottom bar. */
export function moreItemsForRole(role: Role) {
  return itemsForRole(role).filter((i) => !BOTTOM_PRIMARY.includes(i.href));
}

export function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/" || pathname === "";
  if (href === "/admin") return pathname === "/admin" || pathname === "/admin/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
