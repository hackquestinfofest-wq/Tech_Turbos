/**
 * Turns one incoming SMS into a road report and a short reply. Pure: storage
 * and look-ups are passed in, so it is unit tested without Firebase.
 *
 * The sender's number is never stored. Reports carry a one-way hash of it as
 * their device id, which is enough to group repeated texts from one phone.
 */
import { matchRoad, parseSms } from "../../../src/lib/sms/parse";
import type { Report, Road } from "../../../src/lib/types";

export interface IncomingSms {
  /** Hash of the sender's number */
  senderId: string;
  /** The sender's number, used only to look up the volunteer roster */
  phone: string | null;
  text: string;
  /** The provider's message id, or a hash of sender + text + minute */
  messageId: string;
  receivedAt: number;
}

export interface SmsDeps {
  roads: Road[];
  /** Villages this number volunteers for, or null when it is not on the roster */
  volunteerVillages: (phone: string) => Promise<string[] | null>;
  /** "exists" when this message was already saved (providers retry) */
  saveReport: (report: Omit<Report, "syncStatus"> & { syncStatus: "synced" }) => Promise<"created" | "exists">;
}

export interface SmsResult {
  reply: string;
  reportId?: string;
}

const HELP = "SaarthiLink: send BLOCK <ROAD> or OPEN <ROAD>. Example: BLOCK SHEL";

export async function handleSms(sms: IncomingSms, deps: SmsDeps): Promise<SmsResult> {
  const parsed = parseSms(sms.text);
  if (!parsed.ok) return { reply: HELP };

  const match = matchRoad(parsed.road, deps.roads);
  if (!match.ok) {
    const codes = match.codes.join(", ");
    return {
      reply:
        match.reason === "ambiguous"
          ? `SaarthiLink: more than one road matches ${parsed.road}. Send one of: ${codes}`
          : `SaarthiLink: road ${parsed.road} not found. Road codes: ${codes}`,
    };
  }

  const road = match.road;
  const villages = sms.phone ? await deps.volunteerVillages(sms.phone) : null;
  const report = {
    id: `sms-${sms.messageId}`,
    roadId: road.id,
    villageId: road.villageId,
    status: parsed.status,
    clientTimestamp: sms.receivedAt,
    deviceId: sms.senderId,
    syncStatus: "synced" as const,
    source: "sms" as const,
    // Volunteers on the roster keep their trust; anyone else counts as unverified.
    reporterRole: villages?.includes(road.villageId) ? ("volunteer" as const) : ("unverified" as const),
  };
  await deps.saveReport(report);
  const word = parsed.status === "blocked" ? "BLOCKED" : "OPEN";
  return { reply: `SaarthiLink: thank you. ${road.name} reported ${word}. A volunteer will check.`, reportId: report.id };
}
