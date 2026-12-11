import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithIntl } from "../../../tests/render";
import { StatusPill } from "./StatusPill";

describe("StatusPill", () => {
  it.each([
    ["open", "Open"],
    ["blocked", "Blocked"],
    ["unverified", "Unverified"],
    ["conflicting", "Conflicting"],
  ] as const)("shows a text label for %s, not colour alone", (status, label) => {
    renderWithIntl(<StatusPill status={status} />);
    const pill = screen.getByText(label);
    expect(pill).toHaveAttribute("data-status", status);
    expect(pill.querySelector("svg")).not.toBeNull();
  });

  it("uses the semantic colour for the border only", () => {
    renderWithIntl(<StatusPill status="blocked" />);
    expect(screen.getByText("Blocked").className).toContain("border-status-blocked");
    expect(screen.getByText("Blocked").className).toContain("text-ink");
  });
});
