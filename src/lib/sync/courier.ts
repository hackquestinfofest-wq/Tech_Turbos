/**
 * Courier export and import. Export saves this phone's waiting reports to a
 * file (they stay in the outbox and are still sent from here when there is
 * signal). Import puts another phone's reports into this phone's outbox, so
 * they go out with the next sync. Reports are stored and forwarded: a phone
 * that imported a file can export them again.
 */
import { getDeviceId } from "../device";
import type { Snapshot } from "../data/seed";
import { getState } from "../data/store";
import { write } from "../data/write";
import { hasEntry, listOutbox, updateEntry, type OutboxEntry } from "../offline/outbox";
import type { Report } from "../types";
import { buildBundle, bundleFileName, isCarried, parseBundle, type BundleEntry } from "./bundle";

export interface ExportResult {
  fileName: string;
  json: string;
  count: number;
}

/** Null when nothing is waiting to be sent. */
export async function exportBundle(now = Date.now()): Promise<ExportResult | null> {
  const outbox = await listOutbox();
  const bundle = buildBundle(outbox, getDeviceId(), now);
  if (bundle.entries.length === 0) return null;
  await Promise.all(bundle.entries.map((e) => updateEntry(e.id, { exportedAt: now })));
  return { fileName: bundleFileName(new Date(now)), json: JSON.stringify(bundle), count: bundle.entries.length };
}

export interface ImportResult {
  added: number;
  /** Already on this phone, or not valid */
  skipped: number;
}

async function alreadyHere(e: BundleEntry, s: Snapshot) {
  if (await hasEntry(e.id)) return true;
  return e.kind === "report" && s.reports.some((r) => r.id === e.recordId);
}

/** Null when the file is not a SaarthiLink reports file. */
export async function importBundle(text: string, via: OutboxEntry["via"] = "courier"): Promise<ImportResult | null> {
  const { snapshot } = getState();
  const parsed = parseBundle(text, {
    roadIds: new Set(snapshot.roads.map((r) => r.id)),
    villageIds: new Set(snapshot.villages.map((v) => v.id)),
  });
  if (!parsed) return null;

  let added = 0;
  let skipped = parsed.skipped;
  for (const e of parsed.entries) {
    if (await alreadyHere(e, getState().snapshot)) {
      skipped++;
      continue;
    }
    const report = e.kind === "report" ? ({ ...e.payload, syncStatus: "saved", source: via === "app" ? "courier" : via } as unknown as Report) : null;
    await write({
      id: e.id,
      kind: e.kind,
      recordId: e.recordId,
      payload: report ? { ...e.payload, source: report.source } : e.payload,
      clientTimestamp: e.clientTimestamp,
      deviceId: e.deviceId,
      via,
      apply: (s) => (report ? { ...s, reports: [report, ...s.reports] } : s),
    });
    added++;
  }
  return { added, skipped };
}

/** How many reports a courier file from this phone would hold right now. */
export function carriedCount(outbox: OutboxEntry[]) {
  return outbox.filter(isCarried).length;
}
