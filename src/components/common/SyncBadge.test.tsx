import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithIntl } from "../../../tests/render";
import { SyncBadge } from "./SyncBadge";

describe("SyncBadge", () => {
  it.each([
    ["saved", "Saved on phone"],
    ["queued", "Waiting to send"],
    ["synced", "Sent"],
    ["conflict", "Needs a check"],
  ] as const)("labels %s", (status, label) => {
    renderWithIntl(<SyncBadge status={status} />);
    expect(screen.getByText(label)).toHaveAttribute("data-sync", status);
  });
});
