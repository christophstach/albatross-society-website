import { fireEvent, render, waitFor } from "@solidjs/testing-library";
import axe from "axe-core";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { expectElement, sentJson } from "../dom-test-utils";
import { ACROSS_IBERIA_JOURNEY } from "../content/journeys";
import { I18nProvider, SUPPORTED_LOCALES } from "../i18n";
import { DICTIONARIES } from "../i18n/dictionaries";
import { InquiryForm } from "./InquiryForm";

describe("InquiryForm", () => {
  it("validates required fields, submits valid inquiries via POST /api/inquiries, and resets cleanly", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.includes("/api/inquiries")) {
        return Response.json({ ok: true, id: "inq-test-1" }, { status: 201 });
      }
      return Response.json({ journeys: [ACROSS_IBERIA_JOURNEY] }, { status: 200 });
    });

    const { getByRole, getByLabelText, getAllByRole, queryAllByRole } = render(() => (
      <I18nProvider locale="en">
        <InquiryForm idPrefix="test-inquiry" />
      </I18nProvider>
    ));

    const submitButton = getByRole("button", { name: "Send Inquiry" });
    fireEvent.click(submitButton);
    flush();

    const alerts = getAllByRole("alert");
    expect(alerts).toHaveLength(2);

    const nameInput = expectElement(getByLabelText("Your Name"), HTMLInputElement);
    const emailInput = expectElement(getByLabelText("Email Address"), HTMLInputElement);
    expect(nameInput.getAttribute("aria-invalid")).toBe("true");
    expect(emailInput.getAttribute("aria-invalid")).toBe("true");

    fireEvent.input(nameInput, { target: { value: "Claire Lin" } });
    fireEvent.input(emailInput, { target: { value: "claire@example.com" } });
    flush();

    expect(queryAllByRole("alert")).toHaveLength(0);

    fireEvent.click(submitButton);
    flush();

    await waitFor(() => {
      expect(document.activeElement).toBe(
        getByRole("heading", { level: 3, name: "Thank You — Your Note Is In" }),
      );
    });

    const postCall = fetchMock.mock.calls.find(
      ([url, init]) => url === "/api/inquiries" && init?.method === "POST",
    );
    expect(postCall).toBeTruthy();
    expect(sentJson(postCall?.[1])).toMatchObject({
      name: "Claire Lin",
      email: "claire@example.com",
      journeySlug: "across-iberia",
      groupSize: "couple",
      preferredSeason: "spring",
      locale: "en",
    });

    fireEvent.click(getByRole("button", { name: "Send Another Note" }));
    flush();

    expect(document.activeElement).toBe(getByLabelText("Your Name"));
    expect(expectElement(getByLabelText("Your Name"), HTMLInputElement).value).toBe("");
    expect(expectElement(getByLabelText("Email Address"), HTMLInputElement).value).toBe("");
  });

  it("checks server limits before sending, including the trip focus prefix", () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({}));
    const { getByLabelText, getByRole, getAllByRole } = render(() => <InquiryForm />);
    const name = getByLabelText("Your Name");
    const email = getByLabelText("Email Address");
    const message = getByLabelText("Notes & Courses on Your List");
    const submit = getByRole("button", { name: "Send Inquiry" });
    fireEvent.input(name, { target: { value: "A".repeat(121) } });
    fireEvent.input(email, { target: { value: "a".repeat(195) + "@b.com" } });
    fireEvent.input(message, { target: { value: "m".repeat(4000) } });
    flush();
    fireEvent.click(submit);
    flush();
    expect(getAllByRole("alert")).toHaveLength(3);
    expect(document.activeElement).toBe(name);
    fireEvent.input(name, { target: { value: "Claire" } });
    fireEvent.input(email, { target: { value: "claire@example.com" } });
    flush();
    fireEvent.click(submit);
    flush();
    expect(document.activeElement).toBe(message);
    expect(fetchMock.mock.calls.some(([url]) => url === "/api/inquiries")).toBe(false);
  });

  it("keeps the selected journey when the catalog refreshes after page load", async () => {
    const refreshed = {
      ...ACROSS_IBERIA_JOURNEY,
      title: { ...ACROSS_IBERIA_JOURNEY.title, en: "Updated Iberia" },
    };
    vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      Response.json({ journeys: [refreshed] }),
    );
    const { getByLabelText, getByRole } = render(() => (
      <InquiryForm initialJourney="across-iberia" />
    ));
    const select = expectElement(getByLabelText("Journey of Interest"), HTMLSelectElement);
    await waitFor(() => {
      expect(getByRole("option", { name: "Updated Iberia" })).toBeTruthy();
    });
    expect(select.value).toBe("across-iberia");
  });

  it("renders published journeys plus bespoke option and honors initialJourney preselection", () => {
    const { getByLabelText } = render(() => (
      <I18nProvider locale="en">
        <InquiryForm idPrefix="bespoke-inquiry" initialJourney="bespoke" />
      </I18nProvider>
    ));

    const journeySelect = expectElement(getByLabelText("Journey of Interest"), HTMLSelectElement);
    expect(journeySelect.value).toBe("bespoke");
    expect(Array.from(journeySelect.options).map((option) => option.value)).toEqual([
      "across-iberia",
      "bespoke",
    ]);
  });

  it("preserves the selected journey emphasis in the submitted message", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.includes("/api/inquiries")) {
        return Response.json({ ok: true, id: "inq-emphasis-1" }, { status: 201 });
      }
      return Response.json({ journeys: [ACROSS_IBERIA_JOURNEY] }, { status: 200 });
    });

    const { getByRole, getByLabelText } = render(() => (
      <I18nProvider locale="en">
        <InquiryForm idPrefix="emphasis-inquiry" />
      </I18nProvider>
    ));

    fireEvent.input(getByLabelText("Your Name"), { target: { value: "Daniel Tan" } });
    fireEvent.input(getByLabelText("Email Address"), { target: { value: "daniel@example.com" } });
    fireEvent.click(getByLabelText(/Autumn/i));
    fireEvent.click(getByLabelText(/3–7 Guests/i));
    fireEvent.change(getByLabelText("Trip Focus"), {
      target: { value: "parallel-program" },
    });
    fireEvent.input(getByLabelText("Notes & Courses on Your List"), {
      target: { value: "Traveling with my non-golfing spouse." },
    });
    flush();

    fireEvent.click(getByRole("button", { name: "Send Inquiry" }));
    flush();

    await waitFor(() => {
      expect(document.activeElement).toBe(
        getByRole("heading", { level: 3, name: "Thank You — Your Note Is In" }),
      );
    });

    const postCall = fetchMock.mock.calls.find(
      ([url, init]) => url === "/api/inquiries" && init?.method === "POST",
    );
    expect(postCall).toBeTruthy();
    expect(sentJson(postCall?.[1])).toMatchObject({
      name: "Daniel Tan",
      email: "daniel@example.com",
      preferredSeason: "autumn",
      groupSize: "small-group",
      message:
        "[Emphasis: Golf + Dedicated Companion Program]\n\nTraveling with my non-golfing spouse.",
    });
  });

  it("sends an empty trap and the time since the form appeared, restarting for another note", async () => {
    const now = vi.spyOn(performance, "now").mockReturnValue(1000);
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (input) =>
        input === "/api/inquiries"
          ? Response.json({ ok: true, id: "inq-1" }, { status: 201 })
          : Response.json({ journeys: [ACROSS_IBERIA_JOURNEY] }),
      );
    const { container, getByLabelText, getByRole, queryByRole } = render(() => <InquiryForm />);

    const trap = container.querySelector<HTMLInputElement>('input[name="website"]');
    expect(trap?.tabIndex).toBe(-1);
    expect(trap?.autocomplete).toBe("off");
    expect(trap?.closest('[aria-hidden="true"]')).toBeTruthy();
    expect(queryByRole("textbox", { name: "" })).toBeNull();
    // Without the trap, the name field is still the first keyboard stop.
    const stops = [...container.querySelectorAll<HTMLElement>("input, select, textarea, button")];
    expect(stops.find((element) => element.tabIndex >= 0)).toBe(getByLabelText("Your Name"));

    const submitAt = async (time: number) => {
      fireEvent.input(getByLabelText("Your Name"), { target: { value: "Claire" } });
      fireEvent.input(getByLabelText("Email Address"), { target: { value: "claire@example.com" } });
      flush();
      now.mockReturnValue(time);
      fireEvent.click(getByRole("button", { name: "Send Inquiry" }));
      await waitFor(() => {
        expect(getByRole("button", { name: "Send Another Note" })).toBeTruthy();
      });
      const calls = fetchMock.mock.calls.filter(([url]) => url === "/api/inquiries");
      return sentJson(calls.at(-1)?.[1]);
    };

    expect(await submitAt(6000.9)).toMatchObject({ website: "", elapsedMs: 5000 });
    now.mockReturnValue(10_000);
    fireEvent.click(getByRole("button", { name: "Send Another Note" }));
    flush();
    expect(await submitAt(14_000)).toMatchObject({ website: "", elapsedMs: 4000 });
  });

  it.each(SUPPORTED_LOCALES)(
    "explains each rejection and keeps the entered values in %s",
    async (locale) => {
      const copy = DICTIONARIES[locale].inquiry;
      let status = 0;
      vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
        if (input !== "/api/inquiries") {
          return Response.json({ journeys: [ACROSS_IBERIA_JOURNEY] });
        }
        if (status === 0) throw new TypeError("offline");
        if (status === 429) return new Response("error code: 1015", { status });
        return Response.json({ error: "server text" }, { status });
      });
      const { container, getByLabelText, getByRole, queryByRole } = render(() => (
        <I18nProvider locale={locale}>
          <InquiryForm />
        </I18nProvider>
      ));
      const values = [
        [copy.nameLabel, "林小姐"],
        [copy.emailLabel, "claire@example.com"],
        [copy.messageLabel, "Oitavos Dunes"],
      ] as const;
      for (const [label, value] of values) {
        fireEvent.input(getByLabelText(label), { target: { value } });
      }
      flush();

      for (const [code, message] of [
        [400, copy.errorTooSoon],
        [413, copy.errorTooLarge],
        [429, copy.errorTooMany],
        [503, copy.errorSubmitFailed],
        [403, copy.errorSubmitFailed],
        [500, copy.errorSubmitFailed],
        // A success without a confirmation is not a success.
        [201, copy.errorSubmitFailed],
        [0, copy.errorSubmitFailed],
      ] as const) {
        status = code;
        fireEvent.click(getByRole("button", { name: copy.submitCta }));
        flush();
        expect(queryByRole("alert")).toBeNull();
        // oxlint-disable-next-line no-await-in-loop -- Each attempt depends on the form state left by the previous one.
        await waitFor(() => {
          expect(getByRole("alert").textContent).toBe(message);
        });
        for (const [label, value] of values) {
          expect(getByLabelText(label)).toHaveProperty("value", value);
        }
      }

      const results = await axe.run(container, {
        rules: { "color-contrast": { enabled: false } },
      });
      expect(results.violations).toEqual([]);
    },
  );
});
