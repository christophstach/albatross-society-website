import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "../content/journeys";
import { JourneyDetail } from "./JourneyDetail";

describe("Dedicated subpages and localized re-exports", () => {
  it("omits empty journey facts, stops and inclusions", () => {
    const empty = { en: "", "zh-Hans": "", "zh-Hant": "" };
    const journey = { ...ACROSS_IBERIA_JOURNEY, season: empty, stops: [], inclusions: [] };
    const { container } = render(() => <JourneyDetail journey={journey} />);
    expect(container.querySelectorAll(".journey-facts__item")).toHaveLength(3);
    expect(container.querySelector("#journey-itinerary-heading")).toBeNull();
    expect(container.querySelector("#journey-inclusions-heading")).toBeNull();
  });
});
