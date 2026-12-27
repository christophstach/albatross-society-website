import type { AdminUser } from "@albatross/contracts/schemas";
import { render } from "@solidjs/testing-library";
import type { JSX } from "@solidjs/web";
import { RouterContextProvider } from "@tanstack/solid-router";
import { onTestFinished } from "vitest";
import App from "./App";
import { createAppRouter } from "./router";

/** Renders one component that uses the router, without any page around it. */
export function renderWithRouter(component: () => JSX.Element, url = "/admin") {
  const router = createAppRouter(url);
  const view = render(() => (
    <RouterContextProvider router={router}>{() => component()}</RouterContextProvider>
  ));
  return { ...view, router };
}

/** Opens the whole site at an address, with the browser's own history. */
export async function openSite(url: string) {
  window.history.replaceState(null, "", url);
  const router = createAppRouter();
  onTestFinished(() => router.history.destroy());
  await router.load();
  return { ...render(() => <App router={router} />), router };
}

/** Adds what the server puts into an admin page for the confirmed administrator. */
export function embedAdmin(user: AdminUser | string): void {
  const script = document.createElement("script");
  script.type = "application/json";
  script.id = "admin-user";
  script.textContent = typeof user === "string" ? user : JSON.stringify(user);
  document.body.append(script);
  onTestFinished(() => script.remove());
}
