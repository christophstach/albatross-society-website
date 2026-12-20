import { RouterProvider } from "@tanstack/solid-router";
import { runWithOwner } from "solid-js";
import { createAppRouter, type AppRouter } from "./router";
import "./styles/index.css";

let browserRouter: AppRouter | undefined;

export function getBrowserRouter(): AppRouter {
  // Create the client router outside Solid's active hydration owner so its
  // internal reactive primitives do not shift hydration keys relative to SSR
  // (where `serverRenderSetup` creates the router before `renderToStream`).
  browserRouter ??= runWithOwner(null, () => createAppRouter());
  return browserRouter;
}

export function resetBrowserRouterForTests(): void {
  browserRouter = undefined;
}

export interface AppProps {
  readonly router?: AppRouter;
}

export default function App(props: AppProps) {
  return <RouterProvider router={props.router ?? getBrowserRouter()} />;
}
