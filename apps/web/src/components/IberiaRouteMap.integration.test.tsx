import { fireEvent, render } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "../i18n";
import { IberiaRouteMap } from "./IberiaRouteMap";

describe("IberiaRouteMap", () => {
  it("switches active stop on tab click and keyboard navigation", () => {
    const { getByRole } = render(() => (
      <I18nProvider locale="en">
        <IberiaRouteMap />
      </I18nProvider>
    ));

    const lisbonTab = getByRole("tab", { name: /Lisbon & Sintra/i });
    const algarveTab = getByRole("tab", { name: /Comporta & the Algarve/i });
    const valenciaTab = getByRole("tab", { name: /Valencia & Las Fallas/i });

    expect(lisbonTab.getAttribute("aria-selected")).toBe("true");
    expect(getByRole("tabpanel").textContent).toContain("Lisbon & Sintra");

    fireEvent.click(valenciaTab);
    flush();

    expect(valenciaTab.getAttribute("aria-selected")).toBe("true");
    expect(lisbonTab.getAttribute("aria-selected")).toBe("false");
    expect(getByRole("tabpanel").textContent).toContain("Valencia & Las Fallas");

    fireEvent.keyDown(valenciaTab, { key: "Home" });
    flush();
    expect(lisbonTab.getAttribute("aria-selected")).toBe("true");

    fireEvent.keyDown(lisbonTab, { key: "ArrowRight" });
    flush();
    expect(algarveTab.getAttribute("aria-selected")).toBe("true");
    expect(getByRole("tabpanel").textContent).toContain("Comporta & the Algarve");

    fireEvent.click(getByRole("button", { name: "Next stop" }));
    flush();
    expect(getByRole("tabpanel").textContent).toContain("Sotogrande & Andalusia");

    fireEvent.click(getByRole("button", { name: "Previous stop" }));
    flush();
    expect(algarveTab.getAttribute("aria-selected")).toBe("true");
  });
});
