import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "../../../tests/render";
import { ConfirmDialog } from "./ConfirmDialog";

describe("ConfirmDialog", () => {
  it("asks in one sentence with two buttons", async () => {
    const onConfirm = vi.fn();
    renderWithIntl(<ConfirmDialog open onOpenChange={() => {}} sentence="Dismiss this report as spam?" onConfirm={onConfirm} />);
    expect(screen.getByText("Dismiss this report as spam?")).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(2);
    await userEvent.click(screen.getByRole("button", { name: "Yes, continue" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
