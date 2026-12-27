import { fireEvent, render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { expectElement } from "../dom-test-utils";
import { I18nProvider } from "../i18n";
import { FaqAccordion } from "./FaqAccordion";

describe("FaqAccordion", () => {
  it("expands and collapses items while updating aria-expanded", () => {
    const { getAllByRole } = render(() => (
      <I18nProvider locale="en">
        <FaqAccordion idPrefix="test-faq" />
      </I18nProvider>
    ));

    const triggers = getAllByRole("button");
    expect(triggers).toHaveLength(5);
    expect(triggers[0]?.getAttribute("aria-expanded")).toBe("true");
    expect(triggers[1]?.getAttribute("aria-expanded")).toBe("false");

    const firstPanelId = triggers[0]?.getAttribute("aria-controls") ?? "";
    const secondPanelId = triggers[1]?.getAttribute("aria-controls") ?? "";
    expect(document.getElementById(firstPanelId)?.hasAttribute("hidden")).toBe(false);
    expect(document.getElementById(secondPanelId)?.hasAttribute("hidden")).toBe(true);

    fireEvent.click(expectElement(triggers[1], HTMLButtonElement));
    flush();

    expect(triggers[0]?.getAttribute("aria-expanded")).toBe("false");
    expect(triggers[1]?.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById(firstPanelId)?.hasAttribute("hidden")).toBe(true);
    expect(document.getElementById(secondPanelId)?.hasAttribute("hidden")).toBe(false);

    fireEvent.click(expectElement(triggers[1], HTMLButtonElement));
    flush();

    expect(triggers[1]?.getAttribute("aria-expanded")).toBe("false");
    expect(document.getElementById(secondPanelId)?.hasAttribute("hidden")).toBe(true);
  });
});
