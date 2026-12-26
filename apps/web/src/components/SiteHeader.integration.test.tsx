import { fireEvent, render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { stubDialog } from "../dialog-test-utils";
import { I18nProvider } from "../i18n";
import { SiteHeader } from "./SiteHeader";

describe("SiteHeader", () => {
  it("opens and closes the mobile drawer via hamburger button, close button, and native cancel", () => {
    const { getByRole, container } = render(() => (
      <I18nProvider locale="en">
        <SiteHeader />
      </I18nProvider>
    ));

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

    fireEvent.click(menuBtn);
    flush();
    expect(drawer.open).toBe(true);

    fireEvent(drawer, new Event("cancel"));
    flush();
    expect(drawer.open).toBe(false);
  });
});
