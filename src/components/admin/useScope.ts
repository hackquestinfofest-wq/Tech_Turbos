"use client";
import { useMemo } from "react";
import { useAppState } from "@/lib/data/store";
import { useSession } from "@/lib/session";

/** Villages this staff member works in: all for super admins, their claims otherwise. */
export function useScope() {
  const { role, villages: mine, villageId } = useSession();
  const villages = useAppState((s) => s.snapshot.villages);
  return useMemo(() => {
    // The village the phone is in always belongs to a staff member's scope, first.
    const ids: string[] | "all" = role === "super_admin" ? "all" : [villageId, ...mine.filter((id) => id !== villageId)];
    // The GPS village first, then the order the session lists them in: maps and filters open on "my" village.
    const rank = (id: string) => (id === villageId ? -1 : ids === "all" ? 0 : ids.indexOf(id));
    const inScope = villages.filter((v) => ids === "all" || ids.includes(v.id)).sort((a, b) => rank(a.id) - rank(b.id));
    return { ids, villages: inScope, has: (id: string) => ids === "all" || ids.includes(id) };
  }, [role, mine, villageId, villages]);
}

/** Village options for filters, with "All" first. */
export function useVillageOptions(allLabel: string) {
  const { villages } = useScope();
  return useMemo(() => [{ value: "all", label: allLabel }, ...villages.map((v) => ({ value: v.id, label: v.name }))], [villages, allLabel]);
}
