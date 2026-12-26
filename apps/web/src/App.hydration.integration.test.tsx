import { stubDialog } from "./dialog-test-utils";
import { hydrate } from "@solidjs/web";
import { cleanup, fireEvent, render, waitFor } from "@solidjs/testing-library";
import { createUniqueId, flush } from "solid-js";
import { afterEach, describe, expect, it } from "vitest";
import App, { resetBrowserRouterForTests } from "./App";
import { createAppRouter } from "./router";

interface HydrationGlobals {
  _$HY?: {
    events: unknown[];
    completed: WeakSet<object>;
    r: Record<string, unknown>;
    s: Record<string, unknown>;
    fe: () => void;
    done?: boolean;
  };
}

function initHydrationRuntime(): void {
  (globalThis as unknown as HydrationGlobals)._$HY = {
    events: [],
    completed: new WeakSet(),
    r: {},
    s: {},
    fe() {},
  };
}

function measureSiblingHydrationId(withPreCreatedRouter: boolean): string {
  initHydrationRuntime();
  const container = document.createElement("div");
  document.body.append(container);
  const preCreatedRouter = withPreCreatedRouter ? createAppRouter("/") : undefined;
  let siblingId = "";

  const dispose = hydrate(() => {
    const tree = App(preCreatedRouter ? { router: preCreatedRouter } : {});
    siblingId = createUniqueId();
    return tree;
  }, container);

  dispose();
  container.remove();
  return siblingId;
}

afterEach(() => {
  cleanup();
  flush();
  resetBrowserRouterForTests();
  delete (globalThis as unknown as HydrationGlobals)._$HY;
  window.history.replaceState(null, "", "/");
});

describe("App SSR/client hydration parity", () => {
  it("produces identical Solid hydration IDs whether router is pre-created (SSR) or lazily created (browser)", () => {
    const ssrSiblingId = measureSiblingHydrationId(true);
    resetBrowserRouterForTests();
    const clientSiblingId = measureSiblingHydrationId(false);

    expect(ssrSiblingId).toMatch(/^\d+$/);
    expect(clientSiblingId).toBe(ssrSiblingId);
  });

  it("mounts interactive navigation drawer when using the lazy browser router", async () => {
    const { getByRole, container } = render(() => <App />);

    await waitFor(() => {
      expect(getByRole("button", { name: "Open navigation menu" })).toBeTruthy();
    });

    const menuBtn = getByRole("button", { name: "Open navigation menu" });
    const drawer = container.querySelector<HTMLDialogElement>("#mobile-navigation-drawer")!;
    stubDialog(drawer);

    expect(menuBtn.getAttribute("aria-expanded")).toBe("false");
    expect(drawer.open).toBe(false);

    fireEvent.click(menuBtn);
    flush();

    expect(menuBtn.getAttribute("aria-expanded")).toBe("true");
    expect(drawer.open).toBe(true);

    const closeBtn = container.querySelector(".mobile-drawer__close") as HTMLButtonElement;
    expect(document.activeElement).toBe(closeBtn);
    fireEvent.click(closeBtn);
    flush();

    expect(menuBtn.getAttribute("aria-expanded")).toBe("false");
    expect(drawer.open).toBe(false);
  });
});
