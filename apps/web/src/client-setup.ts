import { getBrowserRouter } from "./App";

// Mirror `serverRenderSetup` on the client: initialize the browser router
// outside Solid's hydration owner and preload the matched lazy route before
// `hydrate()` begins so `<Loading>` boundaries never suspend or duplicate SSR DOM.
await getBrowserRouter().load();
