"use client";
import { History } from "@/components/icons";
import { useTranslations } from "next-intl";
import { ADMINS, StaffGate } from "@/components/admin/StaffGate";
import { useScope } from "@/components/admin/useScope";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { ShowMoreList } from "@/components/common/ShowMoreList";
import { useRelativeTime } from "@/hooks/useRelativeTime";
import { useAppState } from "@/lib/data/store";
import type { AuditEntry } from "@/lib/types";

const KNOWN = ["status", "assign", "merge", "dismiss", "roadEdit", "villageEdit", "villageAdd", "approve", "reject", "invite", "deactivate", "activate", "role", "villages", "alertRule"];
const STATUS_WORDS = ["open", "blocked", "unverified", "conflicting"];

export function AuditScreen() {
  return (
    <StaffGate roles={ADMINS}>
      <AuditBody />
    </StaffGate>
  );
}

/** Every change: who, what and when. Append-only on the server. */
function AuditBody() {
  const t = useTranslations();
  const ago = useRelativeTime();
  const { audit, roads, reports, villages, facilities, volunteers } = useAppState((s) => s.snapshot);
  const scope = useScope();
  const entries = audit.filter((a) => scope.has(a.villageId)).sort((a, b) => b.at - a.at);

  const targetName = (id: string) =>
    roads.find((r) => r.id === id)?.name ??
    villages.find((v) => v.id === id)?.name ??
    facilities.find((f) => f.id === id)?.name ??
    volunteers.find((v) => v.uid === id)?.name ??
    (reports.some((r) => r.id === id) ? t("admin.aReport") : id);
  const word = (value?: string) => (value && STATUS_WORDS.includes(value) ? t(`status.${value}`) : value && volunteers.find((v) => v.uid === value)?.name) || value || "";

  const what = (a: AuditEntry) => {
    const action = KNOWN.includes(a.action) ? t(`admin.actions.${a.action}`) : a.action;
    const change = a.from && a.to ? t("admin.auditChange", { target: targetName(a.target), from: word(a.from), to: word(a.to) }) : `${targetName(a.target)}${a.to ? ` → ${word(a.to)}` : ""}`;
    return `${action}: ${change}`;
  };

  return (
    <>
      <PageHeader title={t("nav.audit")} />
      <section className="card p-2">
        {entries.length === 0 ? (
          <EmptyState icon={History} message={t("empty.noAudit")} />
        ) : (
          <ShowMoreList
            label={t("nav.audit")}
            items={entries}
            getKey={(a) => a.id}
            render={(a) => (
              <dl className="grid gap-x-4 gap-y-0.5 rounded-2xl px-3 py-3 sm:grid-cols-[10rem_1fr_9rem]">
                <div className="flex gap-2 sm:flex-col sm:gap-0">
                  <dt className="sr-only">{t("admin.auditWho")}</dt>
                  <dd className="font-semibold text-ink">{a.actorName}</dd>
                </div>
                <div>
                  <dt className="sr-only">{t("admin.auditWhat")}</dt>
                  <dd className="text-base text-ink">{what(a)}</dd>
                </div>
                <div>
                  <dt className="sr-only">{t("admin.auditWhen")}</dt>
                  <dd className="text-base text-ink-muted sm:text-right">
                    <time dateTime={new Date(a.at).toISOString()}>{ago(a.at)}</time>
                  </dd>
                </div>
              </dl>
            )}
          />
        )}
      </section>
    </>
  );
}
