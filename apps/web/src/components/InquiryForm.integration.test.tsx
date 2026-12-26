import { cleanup, fireEvent, render, waitFor } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { ACROSS_IBERIA_JOURNEY } from "../content/journeys";
import { I18nProvider } from "../i18n";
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

    const nameInput = getByLabelText("Your Name") as HTMLInputElement;
    const emailInput = getByLabelText("Email Address") as HTMLInputElement;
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
      ([url, init]) => String(url) === "/api/inquiries" && init?.method === "POST",
    );
    expect(postCall).toBeTruthy();
    expect(JSON.parse(String(postCall?.[1]?.body))).toMatchObject({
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
    expect((getByLabelText("Your Name") as HTMLInputElement).value).toBe("");
    expect((getByLabelText("Email Address") as HTMLInputElement).value).toBe("");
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
    const select = getByLabelText("Journey of Interest") as HTMLSelectElement;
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

    const journeySelect = getByLabelText("Journey of Interest") as HTMLSelectElement;
    expect(journeySelect.value).toBe("bespoke");
    expect(Array.from(journeySelect.options).map((option) => option.value)).toEqual([
      "across-iberia",
      "bespoke",
    ]);

    cleanup();
    flush();

    const { getByLabelText: getByLabelTextSlug } = render(() => (
      <I18nProvider locale="en">
        <InquiryForm idPrefix="slug-inquiry" initialJourney="across-iberia" />
      </I18nProvider>
    ));

    const slugSelect = getByLabelTextSlug("Journey of Interest") as HTMLSelectElement;
    expect(slugSelect.value).toBe("across-iberia");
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
      ([url, init]) => String(url) === "/api/inquiries" && init?.method === "POST",
    );
    expect(postCall).toBeTruthy();
    expect(JSON.parse(String(postCall?.[1]?.body))).toMatchObject({
      name: "Daniel Tan",
      email: "daniel@example.com",
      preferredSeason: "autumn",
      groupSize: "small-group",
      message:
        "[Emphasis: Golf + Dedicated Companion Program]\n\nTraveling with my non-golfing spouse.",
    });
  });
});
