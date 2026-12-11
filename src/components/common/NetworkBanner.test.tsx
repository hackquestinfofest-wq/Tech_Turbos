import { act, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "../../../tests/render";
import { NetworkBanner, NetworkPill } from "./NetworkBanner";

afterEach(() => vi.restoreAllMocks());

describe("NetworkBanner", () => {
  it.each([
    ["online", "Online. Reports are sent right away."],
    ["offline", "Offline. Reports are saved on your phone."],
    ["sms", "SMS only. Send BLOCK or OPEN with the road name to report."],
  ] as const)("describes the %s state", (state, text) => {
    renderWithIntl(<NetworkBanner state={state} />);
    expect(screen.getByRole("status")).toHaveTextContent(text);
  });

  it("follows the browser going offline", () => {
    const onLine = vi.spyOn(navigator, "onLine", "get").mockReturnValue(true);
    renderWithIntl(<NetworkBanner />);
    expect(screen.getByRole("status")).toHaveAttribute("data-network", "online");
    onLine.mockReturnValue(false);
    act(() => void window.dispatchEvent(new Event("offline")));
    expect(screen.getByRole("status")).toHaveAttribute("data-network", "offline");
  });
});

describe("NetworkPill", () => {
  it("has a screen-reader label", () => {
    renderWithIntl(<NetworkPill state="offline" />);
    expect(screen.getByText("Offline").textContent).toContain("Network:");
  });
});
