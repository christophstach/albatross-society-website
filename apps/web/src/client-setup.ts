import { getBrowserRouter } from "./App";
import { recoverUnreadableSnapshot } from "./lib/journeysStore";

// Mirror `serverRenderSetup` on the client: initialize the browser router
// outside Solid's hydration owner and preload the matched lazy route before
// `hydrate()` begins so `<Loading>` boundaries never suspend or duplicate SSR DOM.
await Promise.all([getBrowserRouter().load(), recoverUnreadableSnapshot()]);
