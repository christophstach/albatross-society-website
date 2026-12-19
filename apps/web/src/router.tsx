import { createMemoryHistory, createRouter } from "@tanstack/solid-router";
import { routeTree } from "./routeTree.gen";

export function createAppRouter(initialUrl?: string) {
  const history =
    initialUrl !== undefined ? createMemoryHistory({ initialEntries: [initialUrl] }) : undefined;

  return createRouter({
    routeTree,
    ...(history ? { history } : {}),
    defaultPreload: "intent",
    scrollRestoration: true,
  });
}

export type AppRouter = ReturnType<typeof createAppRouter>;

declare module "@tanstack/solid-router" {
  interface Register {
    router: AppRouter;
  }
}
