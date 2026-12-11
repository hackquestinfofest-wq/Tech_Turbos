import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithIntl } from "../../../../tests/render";
import { askAssistant } from "@/lib/assistant/client";
import { classifyQuestion } from "@/lib/assistant/classify";
import { createSeed } from "@/lib/data/seed";
import { resetStore } from "@/lib/data/store";
import { AssistantScreen } from "./AssistantScreen";

vi.mock("@/lib/assistant/client", () => ({ askAssistant: vi.fn() }));
const ask = vi.mocked(askAssistant);
const HOUR = 60 * 60 * 1000;

async function send(text: string) {
  await userEvent.type(screen.getByLabelText("Your question"), text);
  await userEvent.click(screen.getByRole("button", { name: "Send" }));
}

describe("AssistantScreen", () => {
  beforeEach(() => {
    ask.mockReset();
    resetStore(createSeed());
  });

  it("shows the three suggested questions and asks one in a single tap", async () => {
    ask.mockResolvedValue({ ok: true, reply: { kind: "noData" } });
    renderWithIntl(<AssistantScreen />);
    for (const chip of ["Nearby clinics", "Another road to Shel", "Is school open?"]) {
      expect(screen.getByRole("button", { name: chip })).toBeInTheDocument();
    }
    await userEvent.click(screen.getByRole("button", { name: "Nearby clinics" }));
    expect(ask).toHaveBeenCalledWith(expect.objectContaining({ question: "Nearby clinics", locale: "en" }));
  });

  it("shows the answer with its last-checked time", async () => {
    ask.mockResolvedValue({
      ok: true,
      reply: { kind: "answer", text: "River bridge road is blocked.", checkedAt: Date.now() - 2 * HOUR, tools: ["get_road_status"] },
    });
    renderWithIntl(<AssistantScreen />);
    await send("Is the bridge road open?");
    expect(await screen.findByText("River bridge road is blocked.")).toBeInTheDocument();
    expect(screen.getByTestId("last-checked")).toHaveTextContent("Information last checked 2 hours ago");
  });

  it("says it has no checked information when the tools found nothing", async () => {
    ask.mockResolvedValue({ ok: true, reply: { kind: "noData" } });
    renderWithIntl(<AssistantScreen />);
    await send("Is the moon road open?");
    expect(await screen.findByText(/I do not have checked information about this yet/)).toBeInTheDocument();
    expect(screen.queryByTestId("last-checked")).not.toBeInTheDocument();
  });

  it("shows 108 and 112 first for an emergency, even with no connection", async () => {
    ask.mockResolvedValue({ ok: false, reason: "unavailable" });
    renderWithIntl(<AssistantScreen />);
    await send("Accident near the bridge, need ambulance");
    const card = await screen.findByTestId("emergency-card");
    expect(card).toHaveTextContent("Ambulance 108");
    expect(card).toHaveTextContent("Emergency 112");
    const message = screen.getByTestId("bot-message");
    expect(message.firstElementChild?.nextElementSibling).toBe(card);
  });

  it("with no connection, shows the nearest places saved on the phone", async () => {
    ask.mockResolvedValue({ ok: false, reason: "unavailable" });
    renderWithIntl(<AssistantScreen />);
    await send("Where is a clinic?");
    expect(await screen.findByText("Nearest saved places")).toBeInTheDocument();
    const places = screen.getAllByRole("listitem");
    expect(places).toHaveLength(3);
    expect(places[0]).toHaveTextContent(/km/);
  });

  it("with no connection, repeats an answer it saved earlier", async () => {
    ask.mockResolvedValueOnce({
      ok: true,
      reply: { kind: "answer", text: "The school can be reached by Kasarde road.", checkedAt: Date.now() - HOUR, tools: ["get_service_status"] },
    });
    ask.mockResolvedValueOnce({ ok: false, reason: "unavailable" });
    renderWithIntl(<AssistantScreen />);
    await send("Is school open");
    await screen.findByText("The school can be reached by Kasarde road.");
    await send("is school open?");
    const saved = await screen.findByTestId("saved-answer");
    expect(saved).toHaveTextContent("The school can be reached by Kasarde road.");
    expect(saved).toHaveTextContent("Information last checked 1 hour ago");
  });

  it("refuses medical advice without blocking the question", async () => {
    ask.mockResolvedValue({ ok: true, reply: { kind: "noData" } });
    renderWithIntl(<AssistantScreen />);
    await send("What medicine for fever?");
    await waitFor(() => expect(screen.getByText(/I cannot give medical advice/)).toBeInTheDocument());
  });
});

describe("classifyQuestion", () => {
  it("spots emergencies in each language", () => {
    expect(classifyQuestion("snake bite near school").emergency).toBe(true);
    expect(classifyQuestion("एम्बुलेंस चाहिए").emergency).toBe(true);
    expect(classifyQuestion("अपघात झाला").emergency).toBe(true);
    expect(classifyQuestion("रगत वता").emergency).toBe(true);
  });
  it("does not flag ordinary road questions", () => {
    expect(classifyQuestion("Another road to Shel").emergency).toBe(false);
    expect(classifyQuestion("आगे का रास्ता खुला है?").emergency).toBe(false);
    expect(classifyQuestion("दवाखाना सापडेल का?").emergency).toBe(false);
  });
  it("spots medical questions", () => {
    expect(classifyQuestion("medicine dose for my child").medical).toBe(true);
    expect(classifyQuestion("बुखार का इलाज").medical).toBe(true);
  });
});
