import { fireEvent, render, waitFor } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { describe, expect, it, vi } from "vitest";
import { jsonResponse, SAMPLE_INQUIRIES } from "./admin-test-fixtures";
import { InquiryList } from "./InquiryList";
import type { AdminInquiryDto } from "./types";

describe("InquiryList", () => {
  it("opens the inquiry linked in the notification", async () => {
    const original = window.location.href;
    try {
      window.history.replaceState(null, "", "/admin/inquiries?inquiry=inq-1");
      vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
        jsonResponse({ inquiries: SAMPLE_INQUIRIES }),
      );
      const { getByText } = render(() => <InquiryList />);
      await waitFor(() =>
        expect(getByText("Interested in April dates for 6 golfers.")).toBeTruthy(),
      );
    } finally {
      window.history.replaceState(null, "", original);
    }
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

    const { getByRole, getByLabelText, getByText, queryByText } = render(() => <InquiryList />);

    await waitFor(() => {
      expect(getByText("Claire Lin")).toBeTruthy();
    });

    fireEvent.click(getByRole("button", { name: /Claire Lin/i }));
    flush();

    const statusSelect = getByLabelText("Status") as HTMLSelectElement;
    const notesInput = getByLabelText("Admin Notes") as HTMLTextAreaElement;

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
    const multiInquiries: AdminInquiryDto[] = [
      SAMPLE_INQUIRIES[0]!,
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
      },
    ];

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ inquiries: multiInquiries }));

    const { getByLabelText, getByRole, getByText, queryByText } = render(() => <InquiryList />);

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

    const searchInput = getByLabelText("Search inquiries") as HTMLInputElement;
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
});
