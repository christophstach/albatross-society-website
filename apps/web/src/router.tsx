import { createMemoryHistory, createRouter } from "@tanstack/solid-router";
import { routeTree } from "./routeTree.gen";

export function createAppRouter(initialUrl?: string) {
  const history =
    initialUrl !== undefined ? createMemoryHistory({ initialEntries: [initialUrl] }) : undefined;

  return createRouter({
    routeTree,
    ...(history ? { history } : {}),
    // The router reloads the page when a script is missing after a deployment. Preloading on hover
    // would do that to a page nobody asked to leave, so scripts load only after a click.
    defaultPreload: false,
    scrollRestoration: true,
  });
}

export type AppRouter = ReturnType<typeof createAppRouter>;

declare module "@tanstack/solid-router" {
  interface Register {
    router: AppRouter;
  }
}
