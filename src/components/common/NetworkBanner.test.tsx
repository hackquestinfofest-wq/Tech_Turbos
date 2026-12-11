import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithIntl } from "../../../tests/render";
import { syncState } from "@/lib/network";
import type { OutboxEntry } from "@/lib/offline/outbox";
import { NetworkBanner, NetworkPill } from "./NetworkBanner";

const entry = (p: Partial<OutboxEntry> = {}) =>
  ({ id: "e", kind: "report", recordId: "r", payload: {}, clientTimestamp: 1, deviceId: "d", syncStatus: "queued", attempts: 0, ...p }) as OutboxEntry;

describe("syncState", () => {
  it("is offline while a report is only on this phone", () => {
    expect(syncState([entry()])).toBe("offline");
  });
  it("is synced to village once every waiting report has left this phone", () => {
    expect(syncState([entry({ exportedAt: 5 }), entry({ via: "courier" })])).toBe("village");
  });
  it("is synced to hub when nothing is waiting", () => {
    expect(syncState([entry({ syncStatus: "synced" })])).toBe("hub");
    expect(syncState([])).toBe("hub");
  });
});

describe("NetworkBanner", () => {
  it.each([
    ["offline", "Offline. Your reports are saved on this phone."],
    ["village", "Synced to village. Your reports are on another phone, on their way to the panchayat."],
    ["hub", "Synced to hub. The panchayat has your reports."],
  ] as const)("describes the %s state", (state, text) => {
    renderWithIntl(<NetworkBanner state={state} online={false} />);
    expect(screen.getByRole("status")).toHaveTextContent(text);
  });

  it("marks online features as an extra, never the main state", () => {
    renderWithIntl(<NetworkBanner state="hub" online />);
    expect(screen.getByTestId("online-extra")).toHaveTextContent("Online extra");
  });
});

describe("NetworkPill", () => {
  it("has a screen-reader label", () => {
    renderWithIntl(<NetworkPill state="hub" />);
    expect(screen.getByText("Sync: Synced to hub")).toBeInTheDocument();
  });
});
