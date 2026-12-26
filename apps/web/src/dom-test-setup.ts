import { cleanup } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, beforeEach } from "vitest";
import { resetJourneysCacheForTests } from "./lib/journeysStore";
import { resetSiteMediaStoreForTests } from "./lib/siteMediaStore";

// jsdom files share one window and module graph (`isolate: false`).
beforeEach(() => {
  resetJourneysCacheForTests();
  resetSiteMediaStoreForTests();
  document.title = "";
  document.documentElement.lang = "";
  document.documentElement.dir = "";
  window.localStorage.clear();
  window.history.replaceState(null, "", "/");
});

afterEach(() => {
  cleanup();
  flush();
});
