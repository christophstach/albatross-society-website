import { describe, expect, it, vi } from "vitest";
import { jsonResponse, SAMPLE_USER } from "../components/admin/admin-test-fixtures";
import { embedAdmin } from "../router-test-utils";
import { getInitialAdminSession, recoverUnreadableAdmin } from "./admin-session";

describe("the administrator of an admin page", () => {
  it("comes from the page, without a request", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    embedAdmin(SAMPLE_USER);
    await recoverUnreadableAdmin();
    expect(getInitialAdminSession()).toEqual(SAMPLE_USER);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ["is missing", undefined],
    ["is empty", ""],
    ["is not JSON", "{"],
    ["has the wrong shape", JSON.stringify({ email: SAMPLE_USER.email })],
  ])("comes from the API when the embedded one %s", async (_case, embedded) => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(jsonResponse({ user: SAMPLE_USER }));
    if (embedded !== undefined) embedAdmin(embedded);
    expect(getInitialAdminSession()).toBeUndefined();
    await recoverUnreadableAdmin();
    expect(getInitialAdminSession()).toEqual(SAMPLE_USER);
  });

  it("is unavailable when the API does not answer either", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new TypeError("offline"));
    await recoverUnreadableAdmin();
    expect(getInitialAdminSession()).toBe("unavailable");
  });
});
