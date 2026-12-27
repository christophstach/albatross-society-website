import { fireEvent, waitFor } from "@solidjs/testing-library";
import axe from "axe-core";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { expectElement } from "../../dom-test-utils";
import { renderWithRouter } from "../../router-test-utils";
import { jsonResponse, SAMPLE_INQUIRIES } from "./admin-test-fixtures";
import { InquiryList } from "./InquiryList";
import type { InquiryListItem } from "@albatross/contracts/schemas";

describe("InquiryList", () => {
  it("opens the inquiry linked in the notification", async () => {
    const original = window.location.href;
    try {
      window.history.replaceState(null, "", "/admin/inquiries?inquiry=inq-1");
      vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
        jsonResponse({ inquiries: SAMPLE_INQUIRIES }),
      );
      const { getByText } = renderWithRouter(() => <InquiryList />);
      await waitFor(() =>
        expect(getByText("Interested in April dates for 6 golfers.")).toBeTruthy(),
      );
    } finally {
      window.history.replaceState(null, "", original);
    }
  });

  it("shows an error instead of an unreadable list, and recovers on refresh", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ inquiries: [{ ...SAMPLE_INQUIRIES[0], status: 1 }] }))
      .mockResolvedValueOnce(jsonResponse({ inquiries: SAMPLE_INQUIRIES }));
    const { getByRole, getByText, queryByText } = renderWithRouter(() => <InquiryList />);
    await waitFor(() =>
      expect(getByRole("alert").textContent).toContain("The server sent an unexpected response."),
    );
    expect(queryByText("Claire Lin")).toBeNull();
    fireEvent.click(getByRole("button", { name: /Refresh|Retry/ }));
    await waitFor(() => expect(getByText("Claire Lin")).toBeTruthy());
  });

  it("returns to sign-in when the session expired before saving", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ inquiries: SAMPLE_INQUIRIES }))
      .mockResolvedValueOnce(jsonResponse({ error: "Unauthorized" }, 401));
    const { getByRole, getByText } = renderWithRouter(() => <InquiryList />);
    fireEvent.click(await waitFor(() => getByRole("button", { name: /Claire Lin/ })));
    flush();
    const replace = vi.fn();
    const location = { replace, search: "?inquiry=inq-1", href: window.location.href };
    vi.stubGlobal("window", Object.create(window, { location: { value: location } }));
    fireEvent.click(getByRole("button", { name: "Save Changes" }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/admin/login?inquiry=inq-1"));
    expect(getByText("Your session has expired. Sign in again to continue.")).toBeTruthy();
  });

  it("loads inquiries, expands detail, saves PATCH updates, and deletes with inline confirmation", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ inquiries: SAMPLE_INQUIRIES }))
      .mockResolvedValueOnce(
        jsonResponse({
          inquiry: {
            ...SAMPLE_INQUIRIES[0],
            status: "contacted",
            adminNotes: "Sent itinerary proposal.",
          },
        }),
      )
      .mockResolvedValueOnce(jsonResponse({ ok: true }));

    const { getByRole, getByLabelText, getByText, queryByText } = renderWithRouter(() => (
      <InquiryList />
    ));

    await waitFor(() => {
      expect(getByText("Claire Lin")).toBeTruthy();
    });

    fireEvent.click(getByRole("button", { name: /Claire Lin/i }));
    flush();

    const statusSelect = expectElement(getByLabelText("Status"), HTMLSelectElement);
    const notesInput = expectElement(getByLabelText("Admin Notes"), HTMLTextAreaElement);

    fireEvent.change(statusSelect, { target: { value: "contacted" } });
    fireEvent.input(notesInput, { target: { value: "Sent itinerary proposal." } });
    fireEvent.click(getByRole("button", { name: "Save Changes" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/inquiries/inq-1",
        expect.objectContaining({ method: "PATCH" }),
      );
      expect(getByText("Inquiry updated.")).toBeTruthy();
    });

    fireEvent.click(getByRole("button", { name: "Delete Inquiry" }));
    flush();
    fireEvent.click(getByRole("button", { name: "Confirm Delete" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/admin/inquiries/inq-1",
        expect.objectContaining({ method: "DELETE" }),
      );
      expect(queryByText("Claire Lin")).toBeNull();
    });
  });

  it("shows live status counts on filter tabs and filters client-side by status and search query", async () => {
    const multiInquiries: InquiryListItem[] = [
      ...SAMPLE_INQUIRIES,
      {
        id: "inq-2",
        name: "Marcus Weber",
        email: "marcus@golfclub.de",
        journeySlug: null,
        groupSize: "couple",
        preferredSeason: "autumn",
        message: "Looking for a private autumn itinerary in Scotland.",
        locale: "en",
        status: "contacted",
        adminNotes: "Followed up by email.",
        createdAt: "2026-12-02T11:00:00.000Z",
        updatedAt: "2026-12-02T11:30:00.000Z",
        notification: null,
      },
      {
        id: "inq-3",
        name: "Mei-Ling Chen",
        email: "meiling@taipei.tw",
        journeySlug: "scotland-links",
        groupSize: "private-group",
        preferredSeason: "summer",
        message: "Group of 8 players.",
        locale: "zh-Hant",
        status: "archived",
        adminNotes: "Completed.",
        createdAt: "2026-12-01T08:00:00.000Z",
        updatedAt: "2026-12-01T10:00:00.000Z",
        notification: null,
      },
    ];

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ inquiries: multiInquiries }));

    const { getByLabelText, getByRole, getByText, queryByText } = renderWithRouter(() => (
      <InquiryList />
    ));

    await waitFor(() => {
      expect(getByText("Claire Lin")).toBeTruthy();
      expect(getByText("Marcus Weber")).toBeTruthy();
      expect(getByText("Mei-Ling Chen")).toBeTruthy();
    });

    // Live count badges on filter tabs
    expect(getByRole("tab", { name: /All/ }).textContent).toContain("3");
    expect(getByRole("tab", { name: /New/ }).textContent).toContain("1");
    expect(getByRole("tab", { name: /Contacted/ }).textContent).toContain("1");
    expect(getByRole("tab", { name: /Archived/ }).textContent).toContain("1");

    // Client-side status tab filtering (does not re-fetch)
    fireEvent.click(getByRole("tab", { name: /Contacted/ }));
    flush();

    expect(queryByText("Claire Lin")).toBeNull();
    expect(getByText("Marcus Weber")).toBeTruthy();
    expect(queryByText("Mei-Ling Chen")).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Switch back to All and search by name, email, and journey
    fireEvent.click(getByRole("tab", { name: /All/ }));
    flush();

    const searchInput = expectElement(getByLabelText("Search inquiries"), HTMLInputElement);
    fireEvent.input(searchInput, { target: { value: "taipei.tw" } });
    flush();

    expect(queryByText("Claire Lin")).toBeNull();
    expect(queryByText("Marcus Weber")).toBeNull();
    expect(getByText("Mei-Ling Chen")).toBeTruthy();

    fireEvent.input(searchInput, { target: { value: "bespoke" } });
    flush();

    expect(getByText("Marcus Weber")).toBeTruthy();
    expect(queryByText("Mei-Ling Chen")).toBeNull();

    fireEvent.input(searchInput, { target: { value: "no-such-match" } });
    flush();

    expect(getByText("No inquiries match the current filter or search.")).toBeTruthy();

    // Clear search button restores all inquiries
    fireEvent.click(getByRole("button", { name: "Clear" }));
    flush();

    expect(searchInput.value).toBe("");
    expect(getByText("Claire Lin")).toBeTruthy();
    expect(getByText("Marcus Weber")).toBeTruthy();
    expect(getByText("Mei-Ling Chen")).toBeTruthy();
  });

  it.each([
    ["uncertain", "Notification unconfirmed", "Check the mailbox", "TIMEOUT"],
    ["failed", "Notification failed", "no further attempts", "E_SENDER_NOT_VERIFIED"],
  ] as const)(
    "labels an %s notification in words and keeps the label after saving",
    async (state, label, help, lastError) => {
      const [inquiry] = SAMPLE_INQUIRIES;
      vi.spyOn(globalThis, "fetch")
        .mockResolvedValueOnce(
          jsonResponse({
            inquiries: [{ ...inquiry, notification: { state, attempts: 3, lastError } }],
          }),
        )
        .mockResolvedValueOnce(
          jsonResponse({ inquiry: { ...inquiry, status: "contacted", notification: undefined } }),
        );
      const { container, getByRole, getAllByText, getByText } = renderWithRouter(() => (
        <InquiryList />
      ));
      await waitFor(() => expect(getByText(label)).toBeTruthy());

      const trigger = getByRole("button", { name: /Claire Lin/ });
      const description = trigger.getAttribute("aria-describedby") ?? "";
      expect(document.getElementById(description)?.textContent).toBe(label);

      fireEvent.click(trigger);
      flush();
      const alert = container.querySelector(".admin-alert")?.textContent;
      expect(alert).toContain(help);
      expect(alert).toContain(`Attempts: 3. Code: ${lastError}.`);
      const { violations } = await axe.run(container, {
        rules: { "color-contrast": { enabled: false } },
      });
      expect(violations.map(({ id }) => id)).toEqual([]);

      fireEvent.click(getByRole("button", { name: "Save Changes" }));
      await waitFor(() => expect(getByText("Inquiry updated.")).toBeTruthy());
      expect(getAllByText(new RegExp(label)).length).toBeGreaterThan(0);
    },
  );

  it.each([
    null,
    { state: "pending", attempts: 1, lastError: "E_RATE_LIMIT_EXCEEDED" },
    { state: "sending", attempts: 1, lastError: null },
    { state: "sent", attempts: 1, lastError: null },
  ] as const)("adds no label for %o", async (notification) => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      jsonResponse({ inquiries: [{ ...SAMPLE_INQUIRIES[0], notification }] }),
    );
    const { getByRole, queryByText } = renderWithRouter(() => <InquiryList />);
    await waitFor(() => expect(getByRole("button", { name: /Claire Lin/ })).toBeTruthy());
    expect(queryByText(/^Notification/)).toBeNull();
    expect(getByRole("button", { name: /Claire Lin/ }).hasAttribute("aria-describedby")).toBe(
      false,
    );
  });

  it("starts with the filter and search in the address", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      jsonResponse({ inquiries: SAMPLE_INQUIRIES }),
    );
    const { getByRole, getByLabelText, findByText } = renderWithRouter(
      () => <InquiryList />,
      "/admin/inquiries?status=new&q=claire",
    );
    expect(getByRole("tab", { name: /New/ }).getAttribute("aria-selected")).toBe("true");
    expect(getByLabelText("Search inquiries")).toHaveProperty("value", "claire");
    expect(await findByText("Claire Lin")).toBeTruthy();
  });

  it.each(["Save Changes", "Confirm Delete"])(
    "asks before unsaved notes are lost, but not after %s",
    async (finish) => {
      const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
      vi.spyOn(globalThis, "fetch")
        .mockResolvedValueOnce(jsonResponse({ inquiries: SAMPLE_INQUIRIES }))
        .mockResolvedValueOnce(
          finish === "Save Changes"
            ? jsonResponse({ inquiry: { ...SAMPLE_INQUIRIES[0], adminNotes: "Called." } })
            : jsonResponse({ ok: true }),
        );
      const { findByRole, findByText, getByLabelText, getByRole, router } = renderWithRouter(
        () => <InquiryList />,
        "/admin/inquiries",
      );
      fireEvent.click(await findByRole("button", { name: /Claire Lin/ }));
      flush();
      fireEvent.input(getByLabelText("Admin Notes"), { target: { value: "Called." } });
      flush();
      void router.navigate({ to: "/admin/media" });
      await waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
      expect(router.history.location.pathname).toBe("/admin/inquiries");

      if (finish === "Confirm Delete") {
        fireEvent.click(getByRole("button", { name: /^Delete/ }));
        flush();
      }
      fireEvent.click(getByRole("button", { name: finish }));
      await findByText(/Inquiry (updated|deleted)\./);
      void router.navigate({ to: "/admin/media" });
      await waitFor(() => expect(router.history.location.pathname).toBe("/admin/media"));
      expect(confirm).toHaveBeenCalledTimes(1);
    },
  );
});
