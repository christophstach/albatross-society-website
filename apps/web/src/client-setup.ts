import { getBrowserRouter } from "./App";
import { recoverUnreadableSnapshot } from "./lib/journeysStore";

async function recoverAdminSession(): Promise<void> {
  if (!getBrowserRouter().state.matches.some(({ routeId }) => routeId === "/admin/_workspace")) {
    return;
  }
  // Loads the Schema runtime, so public pages must not reach this import.
  const { recoverUnreadableAdmin } = await import("./lib/admin-session.ts");
  await recoverUnreadableAdmin();
}

// Mirror `serverRenderSetup` on the client: initialize the browser router
// outside Solid's hydration owner and preload the matched lazy route before
// `hydrate()` begins so `<Loading>` boundaries never suspend or duplicate SSR DOM.
await Promise.all([
  getBrowserRouter().load().then(recoverAdminSession),
  recoverUnreadableSnapshot(),
]);
