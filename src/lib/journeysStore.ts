import { getRequestEvent, isServer } from "@solidjs/web";
import { createEffect, createMemo, createSignal, type Accessor } from "solid-js";
import { JOURNEYS, type Journey } from "../content/journeys";

const [cachedJourneys, setCachedJourneys] = createSignal<readonly Journey[]>(JOURNEYS);

let inFlightRequest: Promise<void> | null = null;
let hasFetched = false;

function ensureJourneysLoaded(): void {
  if (
    isServer ||
    typeof window === "undefined" ||
    typeof fetch !== "function" ||
    hasFetched ||
    inFlightRequest !== null
  ) {
    return;
  }

  inFlightRequest = (async () => {
    try {
      const response = await fetch("/api/journeys", {
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        return;
      }

      const payload = (await response.json()) as { journeys?: Journey[] };
      if (Array.isArray(payload.journeys) && payload.journeys.length > 0) {
        setCachedJourneys(payload.journeys);
      }
      hasFetched = true;
    } catch {
      // Keep static fallback journeys when offline or in tests.
    } finally {
      inFlightRequest = null;
    }
  })();
}

export function useJourneys(): Accessor<readonly Journey[]> {
  if (isServer) {
    const snapshot = getRequestEvent()?.locals.publicJourneys as readonly Journey[] | undefined;
    return () => snapshot ?? JOURNEYS;
  }
  if (!hasFetched) {
    const serialized = document.getElementById("public-journeys")?.textContent;
    if (serialized) {
      setCachedJourneys(JSON.parse(serialized) as Journey[]);
      hasFetched = true;
    }
  }
  createEffect(() => true, ensureJourneysLoaded);
  return cachedJourneys;
}

export function usePublishedJourneys(): Accessor<readonly Journey[]> {
  const journeys = useJourneys();

  return createMemo(() => {
    const published = journeys().filter((item) => item.status === "published");
    return published;
  });
}

export function resetJourneysCacheForTests(): void {
  hasFetched = false;
  inFlightRequest = null;
  setCachedJourneys(JOURNEYS);
}
