import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "../../../tests/render";
import { ErrorMessage } from "./ErrorMessage";

describe("ErrorMessage", () => {
  it("shows the plain-language message for a kind", () => {
    renderWithIntl(<ErrorMessage kind="sendFailed" />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not send. Saved on your phone. We will send it when signal returns.",
    );
  });

  it("offers one next step when a retry is given", async () => {
    const onRetry = vi.fn();
    renderWithIntl(<ErrorMessage kind="loadFailed" onRetry={onRetry} />);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("never renders technical text", () => {
    renderWithIntl(<ErrorMessage kind="generic" />);
    expect(screen.getByRole("alert").textContent).not.toMatch(/error|exception|stack|undefined|\bat \w+/i);
  });
});
