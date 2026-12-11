import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderWithIntl } from "../../../tests/render";
import { ShowMoreList } from "./ShowMoreList";

describe("ShowMoreList", () => {
  it("shows 5 items, then the rest after Show more", async () => {
    const items = Array.from({ length: 8 }, (_, i) => `Item ${i}`);
    renderWithIntl(<ShowMoreList items={items} getKey={(s) => s} render={(s) => s} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(5);
    await userEvent.click(screen.getByRole("button", { name: "Show more" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(8);
  });
});
