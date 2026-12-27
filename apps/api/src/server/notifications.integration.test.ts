import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createInquiry, deleteInquiry, type CreateInquiryInput } from "./inquiries.ts";
import { readRecords } from "./log.mock.ts";
import {
  claimNotification,
  deliverNotification,
  processDueNotifications,
  storeResult,
} from "./notifications.ts";
import { createTestDb } from "./sqlite-d1.mock.ts";

const input: CreateInquiryInput = {
  name: "Jane Golfer",
  email: "jane@example.com",
  journeySlug: "across-iberia",
  groupSize: "couple",
  preferredSeason: "autumn",
  message: "Private wishes",
  locale: "en",
};
const start = new Date("2026-12-27T12:00:00.000Z");
const minutes = (count: number) => new Date(start.getTime() + count * 60_000);

let database: ReturnType<typeof createTestDb>;
let env: Record<string, unknown>;
let logs: string[];
const record = (...values: unknown[]) => {
  logs.push(
    values.map((value) => (typeof value === "string" ? value : JSON.stringify(value))).join(" "),
  );
};
const records = () => readRecords(logs.map((line) => [line]));
const attemptRecord = (jobId: string, attempt: number, jobState: string, errorCode?: string) => ({
  ...({
    sent: { level: "info", message: "Inquiry notification was sent." },
    pending: { level: "warn", message: "Inquiry notification will be tried again." },
  }[jobState] ?? { level: "error", message: "Inquiry notification needs attention." }),
  operation: "deliverNotification",
  jobId,
  attempt,
  jobState,
  ...(errorCode ? { errorCode } : {}),
});
const send = vi.fn<() => Promise<unknown>>();
const refuse = (code: string) => async () => {
  throw Object.assign(new Error("refused jane@example.com"), { code });
};
const jobs = () =>
  database.sqlite.prepare("SELECT * FROM inquiry_notifications ORDER BY next_attempt_at").all();
const deliver = (id: string) => deliverNotification(database.db, env, id);

beforeEach(() => {
  vi.useFakeTimers({ now: start });
  database = createTestDb();
  env = { DB: database.DB, INQUIRY_EMAIL: { send }, SITE_URL: "https://example.com" };
  send.mockReset().mockResolvedValue({ messageId: "message-1" });
  logs = [];
  for (const method of ["log", "error", "warn", "info"] as const) {
    vi.spyOn(console, method).mockImplementation(record);
  }
});
afterEach(() => {
  // Every scenario in this file must keep the traveler out of the log.
  expect(logs.join("\n")).not.toMatch(/Jane|jane@|Private wishes|refused/);
  database.sqlite.close();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("claims", () => {
  it("gives a due job to one of two competing processors", async () => {
    const { id } = await createInquiry(database.db, input);
    expect(
      await Promise.all([
        claimNotification(database.db, id, start),
        claimNotification(database.db, id, start),
      ]),
    ).toEqual([1, undefined]);
    expect(jobs()).toMatchObject([{ state: "sending", attempts: 1, claimed_at: start.getTime() }]);
  });

  it("sends once when the request and the schedule overlap", async () => {
    const { id } = await createInquiry(database.db, input);
    await Promise.all([deliver(id), processDueNotifications(env), processDueNotifications(env)]);
    expect(send).toHaveBeenCalledOnce();
  });

  it("does not claim a job before it is due", async () => {
    const { id } = await createInquiry(database.db, input);
    expect(await claimNotification(database.db, id, minutes(-1))).toBeUndefined();
  });

  it("ignores a late answer once the job has become uncertain", async () => {
    const { id } = await createInquiry(database.db, input);
    await claimNotification(database.db, id, start);
    vi.setSystemTime(minutes(6));
    await processDueNotifications(env);
    const uncertain = jobs();
    expect(uncertain).toMatchObject([{ state: "uncertain", last_error: "INTERRUPTED" }]);

    const answers = [
      { type: "sent", messageId: "late" },
      { type: "retryable", code: "E_RATE_LIMIT_EXCEEDED" },
    ] as const;
    expect(
      await Promise.all(
        answers.map((answer) => storeResult(database.db, id, 1, answer, minutes(7))),
      ),
    ).toEqual([undefined, undefined]);
    await processDueNotifications(env);
    expect(jobs()).toEqual(uncertain);
    expect(send).not.toHaveBeenCalled();
  });

  it("does not let an earlier attempt finish a later one", async () => {
    const { id } = await createInquiry(database.db, input);
    send.mockImplementationOnce(refuse("E_RATE_LIMIT_EXCEEDED"));
    await deliver(id);
    expect(await claimNotification(database.db, id, minutes(1))).toBe(2);
    await storeResult(database.db, id, 1, { type: "refused", code: "E_LATE" }, minutes(1));
    expect(jobs()).toMatchObject([{ state: "sending", attempts: 2 }]);
  });
});

describe("delivery", () => {
  it("records a confirmed send and builds the email from the stored inquiry", async () => {
    const { id } = await createInquiry(database.db, input);
    database.sqlite.exec("UPDATE inquiries SET message = '高爾夫 <script>'");
    await deliver(id);
    const text: unknown = expect.stringContaining("高爾夫 <script>");
    const html: unknown = expect.stringMatching(
      new RegExp(`&lt;script&gt;.*https://example.com/admin/inquiries\\?inquiry=${id}`),
    );
    expect(send).toHaveBeenCalledExactlyOnceWith({
      from: { name: "Albatross Society", email: "concierge@albatross-society.com" },
      to: "salomelee128@gmail.com",
      replyTo: "jane@example.com",
      subject: "New inquiry — Jane Golfer",
      text,
      html,
    });
    expect(jobs()).toMatchObject([
      { state: "sent", attempts: 1, message_id: "message-1", sent_at: start.getTime() },
    ]);
    expect(records()).toEqual([attemptRecord(id, 1, "sent")]);
  });

  it("retries a temporary refusal and clears the error on success", async () => {
    const { id } = await createInquiry(database.db, input);
    send.mockImplementationOnce(refuse("E_DAILY_LIMIT_EXCEEDED"));
    await deliver(id);
    expect(jobs()).toMatchObject([
      {
        state: "pending",
        last_error: "E_DAILY_LIMIT_EXCEEDED",
        next_attempt_at: minutes(1).getTime(),
      },
    ]);
    await processDueNotifications(env);
    expect(send).toHaveBeenCalledOnce();

    vi.setSystemTime(minutes(5));
    await processDueNotifications(env);
    expect(jobs()).toMatchObject([{ state: "sent", attempts: 2, last_error: null }]);
    expect(records()).toEqual([
      attemptRecord(id, 1, "pending", "E_DAILY_LIMIT_EXCEEDED"),
      attemptRecord(id, 2, "sent"),
    ]);
  });

  it("fails after seven temporary refusals", async () => {
    const { id } = await createInquiry(database.db, input);
    send.mockImplementation(refuse("E_INTERNAL_SERVER_ERROR"));
    for (let hour = 0; hour < 100; hour += 1) {
      vi.setSystemTime(minutes(hour * 60));
      // oxlint-disable-next-line no-await-in-loop -- Each run continues from the previous one.
      await processDueNotifications(env);
    }
    expect(send).toHaveBeenCalledTimes(7);
    expect(jobs()).toMatchObject([
      { state: "failed", attempts: 7, last_error: "E_INTERNAL_SERVER_ERROR" },
    ]);
    expect(records()).toEqual(
      [1, 2, 3, 4, 5, 6, 7].map((attempt) =>
        attemptRecord(id, attempt, attempt < 7 ? "pending" : "failed", "E_INTERNAL_SERVER_ERROR"),
      ),
    );
  });

  it.each([
    ["a permanent refusal", refuse("E_SENDER_NOT_VERIFIED"), "failed", "E_SENDER_NOT_VERIFIED"],
    [
      "a malformed message",
      async () => {
        throw new TypeError("refused");
      },
      "failed",
      "INVALID_MESSAGE",
    ],
    [
      "an error without a code",
      async () => {
        throw new Error("refused");
      },
      "uncertain",
      "UNKNOWN_ERROR",
    ],
    ["an answer without a message ID", async () => undefined, "uncertain", "MESSAGE_ID_MISSING"],
  ])("does not resend after %s", async (_name, answer, state, code) => {
    const { id } = await createInquiry(database.db, input);
    send.mockImplementation(answer);
    await deliver(id);
    vi.setSystemTime(minutes(60 * 48));
    await processDueNotifications(env);
    expect(send).toHaveBeenCalledOnce();
    expect(jobs()).toMatchObject([{ state, attempts: 1, last_error: code }]);
    expect(records()).toEqual([attemptRecord(id, 1, state, code)]);
  });

  it("stops waiting for the provider after ten seconds", async () => {
    const { id } = await createInquiry(database.db, input);
    send.mockImplementation(() => new Promise(() => {}));
    const delivery = deliver(id);
    await vi.advanceTimersByTimeAsync(9999);
    expect(jobs()).toMatchObject([{ state: "sending" }]);
    await vi.advanceTimersByTimeAsync(1);
    await delivery;
    expect(jobs()).toMatchObject([{ state: "uncertain", last_error: "TIMEOUT" }]);
  });

  it("keeps the job for a corrected deployment when mail is not bound", async () => {
    const { id } = await createInquiry(database.db, input);
    env.INQUIRY_EMAIL = undefined;
    await deliver(id);
    expect(jobs()).toMatchObject([{ state: "pending", last_error: "MAIL_BINDING_MISSING" }]);
  });

  it("retries without sending when the inquiry cannot be read", async () => {
    const { id } = await createInquiry(database.db, input);
    database.sqlite.exec("UPDATE inquiries SET status = 'lost'");
    await deliver(id);
    expect(send).not.toHaveBeenCalled();
    expect(jobs()).toMatchObject([{ state: "pending", last_error: "INQUIRY_UNREADABLE" }]);
  });

  it("does not reject when the database fails after the claim, and never resends", async () => {
    const { id } = await createInquiry(database.db, input);
    send.mockImplementationOnce(async () => {
      database.sqlite.exec("ALTER TABLE inquiry_notifications RENAME TO hidden");
      return { messageId: "message-1" };
    });
    await expect(deliver(id)).resolves.toBeUndefined();
    expect(records()).toEqual([
      {
        level: "error",
        message: "Inquiry notification was not processed.",
        operation: "deliverNotification",
        jobId: id,
        attempt: 1,
        errorTag: "DrizzleQueryError",
        errorCode: "ERR_SQLITE_ERROR",
      },
    ]);
    database.sqlite.exec("ALTER TABLE hidden RENAME TO inquiry_notifications");
    vi.setSystemTime(minutes(10));
    await processDueNotifications(env);
    expect(jobs()).toMatchObject([{ state: "uncertain", last_error: "INTERRUPTED" }]);
    expect(send).toHaveBeenCalledOnce();
  });
});

describe("the schedule", () => {
  it("recovers a job that was never attempted and then skips it", async () => {
    await createInquiry(database.db, input);
    await processDueNotifications(env);
    await processDueNotifications(env);
    expect(send).toHaveBeenCalledOnce();
    expect(jobs()).toMatchObject([{ state: "sent" }]);
  });

  it("handles at most 20 jobs per run, oldest first", async () => {
    for (let index = 0; index < 21; index += 1) {
      vi.setSystemTime(minutes(index));
      // oxlint-disable-next-line no-await-in-loop -- Each inquiry gets its own time.
      await createInquiry(database.db, input);
    }
    await processDueNotifications(env);
    expect(jobs().map(({ state }) => state)).toEqual([
      ...Array.from({ length: 20 }, () => "sent"),
      "pending",
    ]);
  });

  it("leaves a fresh claim alone", async () => {
    const { id } = await createInquiry(database.db, input);
    await claimNotification(database.db, id, start);
    vi.setSystemTime(minutes(5));
    await processDueNotifications(env);
    expect(jobs()).toMatchObject([{ state: "sending" }]);
  });

  it("rejects without a database, so Cloudflare reports the run as failed", async () => {
    await expect(processDueNotifications({})).rejects.toThrow("Database unavailable");
  });
});

it("deletes the job with its inquiry", async () => {
  const { id } = await createInquiry(database.db, input);
  expect(jobs()).toHaveLength(1);
  await deleteInquiry(database.db, id);
  expect(jobs()).toEqual([]);
  await deliver(id);
  expect(send).not.toHaveBeenCalled();
});
