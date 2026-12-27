import { cleanup, render, waitFor } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "../content/journeys";
import {
  recoverUnreadableSnapshot,
  resetJourneysCacheForTests,
  useJourneys,
  usePublishedJourneys,
} from "./journeysStore";

function DualConsumer() {
  const all = useJourneys();
  const published = usePublishedJourneys();
  return (
    <div>
      <span data-testid="all-title">{all()[0]?.title.en}</span>
      <span data-testid="published-title">{published()[0]?.title.en}</span>
    </div>
  );
}

function journeyTitled(en: string) {
  return { ...ACROSS_IBERIA_JOURNEY, title: { ...ACROSS_IBERIA_JOURNEY.title, en } };
}

function embedSnapshot(content: string) {
  const script = document.createElement("script");
  script.type = "application/json";
  script.id = "public-journeys";
  script.textContent = content;
  document.body.append(script);
}

const UNREADABLE = ["{", "{}", JSON.stringify([{ ...journeyTitled("Broken"), stops: null }])];

describe("journeysStore", () => {
  afterEach(() => {
    document.getElementById("public-journeys")?.remove();
  });

  it("reads the embedded snapshot in the first render without a request", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    embedSnapshot(JSON.stringify([journeyTitled("Embedded")]));
    await recoverUnreadableSnapshot();
    const { getByTestId } = render(() => <DualConsumer />);
    expect(getByTestId("all-title").textContent).toBe("Embedded");
    expect(getByTestId("published-title").textContent).toBe("Embedded");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(UNREADABLE)("fetches the journeys before hydration when it reads %.20s", async (text) => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => Response.json({ journeys: [journeyTitled("Fetched")] }));
    embedSnapshot(text);
    await recoverUnreadableSnapshot();
    const { getByTestId } = render(() => <DualConsumer />);
    expect(getByTestId("all-title").textContent).toBe("Fetched");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["malformed", { journeys: [{ slug: "broken" }] }, 200],
    ["failed", { error: "Unavailable" }, 503],
  ])("keeps the built-in journeys after a %s response", async (_case, body, status) => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => Response.json(body, { status }));
    embedSnapshot("{");
    await recoverUnreadableSnapshot();
    const { getByTestId } = render(() => <DualConsumer />);
    // The store asks once more after hydration.
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(getByTestId("all-title").textContent).toBe(ACROSS_IBERIA_JOURNEY.title.en);
  });

  it("deduplicates concurrent /api/journeys fetches across multiple consumers", async () => {
    resetJourneysCacheForTests();

    const updatedJourney = {
      ...ACROSS_IBERIA_JOURNEY,
      title: {
        ...ACROSS_IBERIA_JOURNEY.title,
        en: "Across Iberia Live",
      },
    };

    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async () => {
      return Response.json({ journeys: [updatedJourney] }, { status: 200 });
    });

    const { getByTestId } = render(() => <DualConsumer />);

    await waitFor(() => {
      expect(getByTestId("all-title").textContent).toBe("Across Iberia Live");
      expect(getByTestId("published-title").textContent).toBe("Across Iberia Live");
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/journeys", {
      headers: { Accept: "application/json" },
    });
  });

  it("ignores a response that arrives after the store was reset", async () => {
    const pending: ((response: Response) => void)[] = [];
    vi.spyOn(globalThis, "fetch").mockImplementation(
      async () =>
        new Promise<Response>((resolve) => {
          pending.push(resolve);
        }),
    );
    const respond = (index: number, title: string) => {
      const journey = {
        ...ACROSS_IBERIA_JOURNEY,
        title: { ...ACROSS_IBERIA_JOURNEY.title, en: title },
      };
      pending[index]?.(Response.json({ journeys: [journey] }));
    };

    render(() => <DualConsumer />);
    await waitFor(() => {
      expect(pending).toHaveLength(1);
    });
    cleanup();
    resetJourneysCacheForTests();

    const { getByTestId } = render(() => <DualConsumer />);
    await waitFor(() => {
      expect(pending).toHaveLength(2);
    });
    respond(0, "Stale");
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
    expect(getByTestId("all-title").textContent).toBe(ACROSS_IBERIA_JOURNEY.title.en);

    respond(1, "Current");
    await waitFor(() => {
      expect(getByTestId("all-title").textContent).toBe("Current");
    });
  });
});
