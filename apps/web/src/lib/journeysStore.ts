import { getRequestEvent, isServer } from "@solidjs/web";
import { createEffect, createMemo, createSignal, type Accessor } from "solid-js";
import { isJourneyList } from "@albatross/contracts/guards";
import { JOURNEYS, type Journey } from "../content/journeys";
import { publicApi } from "./api/public.ts";

const [cachedJourneys, setCachedJourneys] = createSignal<readonly Journey[]>(JOURNEYS);

let inFlightRequest: Promise<void> | null = null;
let hasFetched = false;
// Raised by the test reset, so a response requested before it is ignored.
let generation = 0;

async function ensureJourneysLoaded(): Promise<void> {
  if (isServer || typeof window === "undefined" || hasFetched) return;
  if (inFlightRequest !== null) return inFlightRequest;

  const started = generation;
  inFlightRequest = (async () => {
    try {
      const result = await publicApi.listJourneys();
      // Keep the built-in journeys when offline, or when the response breaks the contract.
      if (!result.ok || started !== generation) return;
      setCachedJourneys(result.data.journeys);
      hasFetched = true;
    } finally {
      if (started === generation) inFlightRequest = null;
    }
  })();
  return inFlightRequest;
}

function readSnapshot(): readonly Journey[] | undefined {
  const serialized = document.getElementById("public-journeys")?.textContent;
  if (!serialized) return undefined;
  try {
    const snapshot: unknown = JSON.parse(serialized);
    return isJourneyList(snapshot) ? snapshot : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Runs before hydration. When the embedded snapshot is unreadable, this fetches the journeys that
 * the server rendered, because hydrating with other journeys would leave wrong content on the page.
 */
export async function recoverUnreadableSnapshot(): Promise<void> {
  if (document.getElementById("public-journeys") && !readSnapshot()) await ensureJourneysLoaded();
}

export function useJourneys(): Accessor<readonly Journey[]> {
  // Read the same snapshot synchronously without queuing a reactive update during hydration.
  const embedded = isServer ? undefined : readSnapshot();
  // Register the effect on both paths to keep Solid hydration keys aligned.
  createEffect(
    () => !isServer,
    (client) => {
      if (client && !embedded) void ensureJourneysLoaded();
    },
  );
  if (isServer) {
    const snapshot = getRequestEvent()?.locals.publicJourneys;
    return () => snapshot ?? JOURNEYS;
  }
  return embedded ? () => embedded : cachedJourneys;
}

export function usePublishedJourneys(): Accessor<readonly Journey[]> {
  const journeys = useJourneys();

  return createMemo(() => journeys().filter((item) => item.status === "published"));
}

export function resetJourneysCacheForTests(): void {
  generation += 1;
  hasFetched = false;
  inFlightRequest = null;
  setCachedJourneys(JOURNEYS);
}
