"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { CheckRow, Field } from "@/components/admin/Field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { saveAlertRule } from "@/lib/data/admin-actions";
import type { AlertRule } from "@/lib/data/seed";

const WHO = ["admin", "volunteers", "residents"] as const;

/** One rule as a plain sentence, with its switch, minutes, who to tell and escalation. */
export function AlertRuleCard({ rule }: { rule: AlertRule }) {
  const t = useTranslations("admin");
  const [draft, setDraft] = useState(rule);
  const [saved, setSaved] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(rule);
  const who = draft.notify.map((w) => t(`who.${w}`)).join(", ");
  const sentence =
    draft.kind === "blocked_longer_than" ? t("ruleBlocked", { who, minutes: draft.minutes }) : draft.kind === "conflict" ? t("ruleConflict", { who }) : t("ruleServiceCut", { who });
  const minutesOk = (n: number) => Number.isInteger(n) && n >= 5 && n <= 1440;
  const valid = draft.notify.length > 0 && (draft.kind !== "blocked_longer_than" || minutesOk(draft.minutes)) && minutesOk(draft.escalateAfterMinutes);

  async function save() {
    await saveAlertRule(draft);
    setSaved(true);
  }

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-line p-4" aria-label={sentence}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-base font-semibold text-ink">{sentence}</p>
        <Switch
          checked={draft.enabled}
          onCheckedChange={(enabled) => {
            setDraft((d) => ({ ...d, enabled }));
            setSaved(false);
          }}
          aria-label={draft.enabled ? t("ruleOn") : t("ruleOff")}
        />
      </div>
      <p className="text-base text-ink-muted">{t("escalation", { minutes: draft.escalateAfterMinutes, chain: draft.escalateTo.join(" → ") })}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {draft.kind === "blocked_longer_than" && (
          <Field id={`m-${rule.id}`} label={t("afterMinutes")}>
            <Input id={`m-${rule.id}`} type="number" inputMode="numeric" min={5} max={1440} value={draft.minutes} onChange={(e) => setDraft((d) => ({ ...d, minutes: Number(e.target.value) }))} aria-invalid={!minutesOk(draft.minutes)} />
          </Field>
        )}
        <Field id={`e-${rule.id}`} label={t("escalateAfter")}>
          <Input id={`e-${rule.id}`} type="number" inputMode="numeric" min={5} max={1440} value={draft.escalateAfterMinutes} onChange={(e) => setDraft((d) => ({ ...d, escalateAfterMinutes: Number(e.target.value) }))} aria-invalid={!minutesOk(draft.escalateAfterMinutes)} />
        </Field>
      </div>
      <fieldset className="flex flex-wrap gap-1">
        <legend className="mb-1 text-base font-medium text-ink">{t("tell")}</legend>
        {WHO.map((w) => (
          <CheckRow
            key={w}
            id={`w-${rule.id}-${w}`}
            label={t(`who.${w}`)}
            checked={draft.notify.includes(w)}
            onChange={(on) => setDraft((d) => ({ ...d, notify: on ? [...d.notify, w] : d.notify.filter((x) => x !== w) }))}
          />
        ))}
      </fieldset>
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" disabled={!dirty || !valid} onClick={save}>{t("saveRule")}</Button>
        <span role="status" className="text-base text-ink-muted">{saved && !dirty ? t("ruleSaved") : ""}</span>
      </div>
    </article>
  );
}
