import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  it("explains what to do next and shows an optional action", () => {
    render(<EmptyState message="Nothing here. Tap Report." action={<button>Report</button>} />);
    expect(screen.getByText("Nothing here. Tap Report.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Report" })).toBeInTheDocument();
  });
});
