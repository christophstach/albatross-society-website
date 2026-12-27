import { fireEvent, render, waitFor } from "@solidjs/testing-library";
import {
  Link,
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/solid-router";
import { createSignal, flush } from "solid-js";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import { useConfirmLeave } from "./confirm-leave";

function Editor() {
  const [text, setText] = createSignal("");
  useConfirmLeave(() => text() !== "");
  return (
    <>
      <input
        aria-label="Text"
        value={text()}
        onInput={(event) => setText(event.currentTarget.value)}
      />
      <Link to="/about">Other</Link>
      <Link to="/privacy">Slow</Link>
      <button
        type="button"
        onClick={() => {
          setText("");
          flush();
        }}
      >
        Save
      </button>
    </>
  );
}

/** Opens the editor after another page, so that Back stays inside the site. */
async function openEditor() {
  window.history.replaceState(null, "", "/about");
  const root = createRootRoute({ component: Outlet });
  const routeTree = root.addChildren([
    createRoute({ getParentRoute: () => root, path: "/about", component: () => <h1>Other</h1> }),
    createRoute({ getParentRoute: () => root, path: "/inquire", component: Editor }),
    createRoute({
      getParentRoute: () => root,
      path: "/privacy",
      loader: () => Promise.withResolvers<undefined>().promise,
    }),
  ]);
  const router = createRouter({ routeTree });
  onTestFinished(() => router.history.destroy());
  const view = render(() => <RouterProvider router={router} />);
  await waitFor(() => view.getByRole("heading", { name: "Other" }));
  await router.navigate({ to: "/inquire" });
  await waitFor(() => view.getByLabelText("Text"));
  const type = (value: string) => {
    fireEvent.input(view.getByLabelText("Text"), { target: { value } });
    flush();
  };
  return { ...view, router, type };
}

/** Whether the browser would show its own warning. */
function warnsBeforeUnload(): boolean {
  return !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));
}

const answer = (leave: boolean) => vi.spyOn(window, "confirm").mockReturnValue(leave);

describe("useConfirmLeave", () => {
  it("stays on the page, with what was typed, when leaving is declined", async () => {
    const confirm = answer(false);
    const { getByLabelText, getByRole, type } = await openEditor();
    type("draft");

    fireEvent.click(getByRole("link", { name: "Other" }));
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
    expect(window.location.pathname).toBe("/inquire");

    window.history.back();
    await waitFor(() => expect(confirm).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(window.location.pathname).toBe("/inquire"));
    expect(getByLabelText("Text")).toHaveProperty("value", "draft");
  });

  it.each(["link", "Back"])("leaves by %s when that is confirmed, and asks once", async (way) => {
    const confirm = answer(true);
    const { getByRole, findByRole, type } = await openEditor();
    type("draft");
    if (way === "link") fireEvent.click(getByRole("link", { name: "Other" }));
    else window.history.back();
    expect(await findByRole("heading", { name: "Other" })).toBeTruthy();
    expect(window.location.pathname).toBe("/about");
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it("does not ask again when the confirmed page has to be loaded as a document", async () => {
    answer(true);
    const { getByRole, getByLabelText, type } = await openEditor();
    type("draft");
    expect(warnsBeforeUnload()).toBe(true);
    fireEvent.click(getByRole("link", { name: "Slow" }));
    // The address changes while the editor is still there. A missing script reloads it now.
    await waitFor(() => expect(window.location.pathname).toBe("/privacy"));
    expect(getByLabelText("Text")).toHaveProperty("value", "draft");
    expect(warnsBeforeUnload()).toBe(false);
  });

  it("warns before the tab closes only while something is unsaved", async () => {
    const { getByRole, type } = await openEditor();
    expect(warnsBeforeUnload()).toBe(false);
    type("draft");
    expect(warnsBeforeUnload()).toBe(true);
    fireEvent.click(getByRole("button", { name: "Save" }));
    expect(warnsBeforeUnload()).toBe(false);
  });

  it("does not ask when only the query changes, or when nothing is unsaved", async () => {
    const confirm = answer(false);
    const { getByRole, findByRole, router, type } = await openEditor();
    type("draft");
    void router.navigate({ href: "/inquire?step=2" });
    await waitFor(() => expect(window.location.search).toBe("?step=2"));
    fireEvent.click(getByRole("button", { name: "Save" }));
    fireEvent.click(getByRole("link", { name: "Other" }));
    expect(await findByRole("heading", { name: "Other" })).toBeTruthy();
    expect(confirm).not.toHaveBeenCalled();
  });
});
