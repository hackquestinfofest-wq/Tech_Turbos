import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "../../../tests/render";
import { BottomSheet } from "./BottomSheet";

describe("BottomSheet", () => {
  it("shows a titled dialog when open", () => {
    renderWithIntl(<BottomSheet open onOpenChange={() => {}} title="Road details">Body text</BottomSheet>);
    expect(screen.getByRole("dialog", { name: "Road details" })).toHaveTextContent("Body text");
  });

  it("renders nothing when closed", () => {
    renderWithIntl(<BottomSheet open={false} onOpenChange={() => {}} title="Hidden">Body</BottomSheet>);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes with a translated close button", async () => {
    const onOpenChange = vi.fn();
    renderWithIntl(<BottomSheet open onOpenChange={onOpenChange} title="Sheet">Body</BottomSheet>);
    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
