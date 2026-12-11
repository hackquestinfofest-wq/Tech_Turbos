import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "../../../tests/render";
import { createSeed } from "@/lib/data/seed";
import { deriveRoadStatus } from "@/lib/status";
import { RoadCard } from "./RoadCard";

const now = Date.now();
const seed = createSeed(now);
const road = seed.roads.find((r) => r.id === "r-shel")!;
const derived = deriveRoadStatus(road, seed.reports, now);

describe("RoadCard", () => {
  it("shows name, status, last check and services cut off", () => {
    renderWithIntl(<RoadCard road={road} derived={derived} facilities={seed.facilities} />);
    expect(screen.getByRole("heading", { name: road.name })).toBeInTheDocument();
    expect(screen.getByText("Blocked")).toBeInTheDocument();
    expect(screen.getByText(/Last checked 2 hours ago/)).toBeInTheDocument();
    expect(screen.getByText(/Shel Primary Health Centre/)).toBeInTheDocument();
  });

  it("labels late reports as unconfirmed", () => {
    renderWithIntl(<RoadCard road={road} derived={derived} facilities={seed.facilities} />);
    expect(screen.getByText(/Reported 5 hours ago, unconfirmed/)).toBeInTheDocument();
  });

  it("is a button when selectable", async () => {
    const onSelect = vi.fn();
    renderWithIntl(<RoadCard road={road} derived={derived} facilities={seed.facilities} onSelect={onSelect} />);
    await userEvent.click(screen.getByRole("button"));
    expect(onSelect).toHaveBeenCalledWith(road);
  });
});
