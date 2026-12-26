import { render, waitFor } from "@solidjs/testing-library";
import { describe, expect, it, vi } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "../content/journeys";
import { resetJourneysCacheForTests, useJourneys, usePublishedJourneys } from "./journeysStore";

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

describe("journeysStore", () => {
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
});
