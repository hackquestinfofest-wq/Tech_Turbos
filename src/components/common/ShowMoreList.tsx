"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

/** Shows at most `limit` items (5 by default, per SPEC.md) before "Show more". */
export function ShowMoreList<T>({
  items,
  render,
  limit = 5,
  getKey,
  label,
}: {
  items: T[];
  render: (item: T) => React.ReactNode;
  getKey: (item: T) => string;
  limit?: number;
  label?: string;
}) {
  const t = useTranslations("common");
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? items : items.slice(0, limit);
  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3" aria-label={label}>
        {visible.map((item) => (
          <li key={getKey(item)}>{render(item)}</li>
        ))}
      </ul>
      {items.length > limit && (
        <Button variant="outline" className="self-center" onClick={() => setExpanded((e) => !e)} aria-expanded={expanded}>
          {expanded ? t("showLess") : t("showMore")}
        </Button>
      )}
    </div>
  );
}
