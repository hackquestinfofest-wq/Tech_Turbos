"use client";
import { useMemo } from "react";
import { useAppState } from "@/lib/data/store";
import { useSession } from "@/lib/session";

/** Villages this staff member works in: all for super admins, their claims otherwise. */
export function useScope() {
  const { role, villages: mine } = useSession();
  const villages = useAppState((s) => s.snapshot.villages);
  return useMemo(() => {
    const ids: string[] | "all" = role === "super_admin" ? "all" : mine;
    const inScope = villages.filter((v) => ids === "all" || ids.includes(v.id));
    return { ids, villages: inScope, has: (id: string) => ids === "all" || ids.includes(id) };
  }, [role, mine, villages]);
}

/** Village options for filters, with "All" first. */
export function useVillageOptions(allLabel: string) {
  const { villages } = useScope();
  return useMemo(() => [{ value: "all", label: allLabel }, ...villages.map((v) => ({ value: v.id, label: v.name }))], [villages, allLabel]);
}
