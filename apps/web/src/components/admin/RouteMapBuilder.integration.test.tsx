import { fireEvent, render } from "@solidjs/testing-library";
import { createSignal, flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "../../content/journeys/across-iberia";
import { RouteMapBuilder } from "./RouteMapBuilder";

describe("RouteMapBuilder", () => {
  it("exposes role='group' on the interactive SVG canvas and preserves pin DOM identity across consecutive keyboard nudges", () => {
    const initialStop = ACROSS_IBERIA_JOURNEY.map.stops[0];
    expect(initialStop).toBeDefined();
    if (!initialStop) {
      return;
    }

    const [mapConfig, setMapConfig] = createSignal(ACROSS_IBERIA_JOURNEY.map);
    const [selectedStopId, setSelectedStopId] = createSignal<string | null>(initialStop.stopId);

    const { getByRole, queryByRole } = render(() => (
      <RouteMapBuilder
        mapConfig={mapConfig()}
        stops={ACROSS_IBERIA_JOURNEY.stops}
        activeLocale="en"
        selectedStopId={selectedStopId()}
        onSelectStop={(id) => setSelectedStopId(id)}
        onChangeMapConfig={(next) => setMapConfig(next)}
      />
    ));

    const canvas = getByRole("group", { name: "Interactive route map builder canvas" });
    expect(canvas.tagName.toLowerCase()).toBe("svg");
    expect(queryByRole("img", { name: "Interactive route map builder canvas" })).toBeNull();

    const pinBefore = canvas.querySelector(`a[href="#stop-card-${initialStop.stopId}"]`);
    expect(pinBefore).toBeTruthy();
    if (!pinBefore) {
      return;
    }

    (pinBefore as unknown as HTMLElement).focus();
    expect(document.activeElement).toBe(pinBefore);

    // Nudge right (+10 x), then down (+10 y), then fine nudge right (+2 x with Shift)
    fireEvent.keyDown(pinBefore, { key: "ArrowRight" });
    flush();

    const pinAfterFirst = canvas.querySelector(`a[href="#stop-card-${initialStop.stopId}"]`);
    expect(pinAfterFirst).toBe(pinBefore);
    expect(document.activeElement).toBe(pinBefore);
    expect(mapConfig().stops[0]?.x).toBe(initialStop.x + 10);
    expect(mapConfig().stops[0]?.y).toBe(initialStop.y);

    fireEvent.keyDown(pinBefore, { key: "ArrowDown" });
    flush();

    const pinAfterSecond = canvas.querySelector(`a[href="#stop-card-${initialStop.stopId}"]`);
    expect(pinAfterSecond).toBe(pinBefore);
    expect(document.activeElement).toBe(pinBefore);
    expect(mapConfig().stops[0]?.x).toBe(initialStop.x + 10);
    expect(mapConfig().stops[0]?.y).toBe(initialStop.y + 10);

    fireEvent.keyDown(pinBefore, { key: "ArrowRight", shiftKey: true });
    flush();

    const pinAfterThird = canvas.querySelector(`a[href="#stop-card-${initialStop.stopId}"]`);
    expect(pinAfterThird).toBe(pinBefore);
    expect(document.activeElement).toBe(pinBefore);
    expect(mapConfig().stops[0]?.x).toBe(initialStop.x + 12);
    expect(mapConfig().stops[0]?.y).toBe(initialStop.y + 10);
    expect(pinBefore.getAttribute("aria-label")).toContain(
      `(${initialStop.x + 12}, ${initialStop.y + 10})`,
    );
  });

  it("nudges the selected stop with touch-friendly directional inspector buttons and keeps the route curve in sync", () => {
    const initialStop = ACROSS_IBERIA_JOURNEY.map.stops[0];
    expect(initialStop).toBeDefined();
    if (!initialStop) {
      return;
    }

    const [mapConfig, setMapConfig] = createSignal(ACROSS_IBERIA_JOURNEY.map);
    const [selectedStopId, setSelectedStopId] = createSignal<string | null>(initialStop.stopId);

    const { getByRole } = render(() => (
      <RouteMapBuilder
        mapConfig={mapConfig()}
        stops={ACROSS_IBERIA_JOURNEY.stops}
        activeLocale="en"
        selectedStopId={selectedStopId()}
        onSelectStop={(id) => setSelectedStopId(id)}
        onChangeMapConfig={(next) => setMapConfig(next)}
      />
    ));

    const canvas = getByRole("group", { name: "Interactive route map builder canvas" });
    const hitTarget = canvas.querySelector(
      `a[href="#stop-card-${initialStop.stopId}"] circle[fill="transparent"]`,
    );
    expect(hitTarget?.getAttribute("r")).toBe("34");

    const initialCurve = mapConfig().routeCurvePath;

    fireEvent.click(getByRole("button", { name: "Move stop right" }));
    flush();
    expect(mapConfig().stops[0]?.x).toBe(initialStop.x + 10);
    expect(mapConfig().stops[0]?.y).toBe(initialStop.y);
    expect(mapConfig().routeCurvePath).not.toBe(initialCurve);

    fireEvent.click(getByRole("button", { name: "Move stop down" }));
    flush();
    expect(mapConfig().stops[0]?.x).toBe(initialStop.x + 10);
    expect(mapConfig().stops[0]?.y).toBe(initialStop.y + 10);

    fireEvent.click(getByRole("button", { name: "Move stop left" }));
    flush();
    expect(mapConfig().stops[0]?.x).toBe(initialStop.x);
    expect(mapConfig().stops[0]?.y).toBe(initialStop.y + 10);

    fireEvent.click(getByRole("button", { name: "Move stop up" }));
    flush();
    expect(mapConfig().stops[0]?.x).toBe(initialStop.x);
    expect(mapConfig().stops[0]?.y).toBe(initialStop.y);
    expect(mapConfig().routeCurvePath).toContain(`M ${initialStop.x} ${initialStop.y}`);
  });
});
