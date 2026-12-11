"use client";
import { BellOff } from "@/components/icons";
import { useTranslations } from "next-intl";
import { ADMINS, StaffGate } from "@/components/admin/StaffGate";
import { useScope } from "@/components/admin/useScope";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { ShowMoreList } from "@/components/common/ShowMoreList";
import { useRelativeTime } from "@/hooks/useRelativeTime";
import { useAppState } from "@/lib/data/store";
import { AlertRuleCard } from "./AlertRuleCard";

export function AlertRulesScreen() {
  return (
    <StaffGate roles={ADMINS}>
      <AlertRulesBody />
    </StaffGate>
  );
}

/** Rules, the escalation chain, and a log of what was sent. Sending is done by Cloud Functions. */
function AlertRulesBody() {
  const t = useTranslations();
  const ago = useRelativeTime();
  const { alertRules, notificationLog, roads } = useAppState((s) => s.snapshot);
  const scope = useScope();
  const rules = alertRules.filter((r) => scope.has(r.villageId));
  const log = notificationLog.filter((n) => scope.has(n.villageId)).sort((a, b) => b.at - a.at);
  const roadName = (id: string) => roads.find((r) => r.id === id)?.name ?? id;

  return (
    <>
      <PageHeader title={t("nav.alertRules")} />
      <section aria-labelledby="rules-title" className="card flex flex-col gap-3 p-3">
        <h2 id="rules-title" className="sr-only">{t("nav.alertRules")}</h2>
        {rules.map((rule) => (
          <AlertRuleCard key={rule.id} rule={rule} />
        ))}
      </section>
      <section aria-labelledby="log-title" className="card flex flex-col gap-2 p-3">
        <h2 id="log-title" className="px-2 pt-2 text-xl font-semibold">{t("admin.notificationLog")}</h2>
        {log.length === 0 ? (
          <EmptyState icon={BellOff} message={t("admin.noNotifications")} />
        ) : (
          <ShowMoreList
            items={log}
            getKey={(n) => n.id}
            render={(n) => (
              <div className="flex flex-col rounded-2xl px-3 py-2">
                <span className="text-base text-ink">{t("admin.notificationSent", { who: n.sentTo, road: roadName(n.roadId) })}</span>
                <span className="text-base text-ink-muted">
                  {ago(n.at)}
                  {n.escalationLevel > 0 ? ` · ${t("admin.escalationLevel", { level: n.escalationLevel })}` : ""}
                </span>
              </div>
            )}
          />
        )}
      </section>
    </>
  );
}
