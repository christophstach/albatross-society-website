import { and, asc, eq, lt, lte, sql } from "drizzle-orm";
import { Effect, Result } from "effect";
import { createDb, type AppDb } from "../db/client.ts";
import { inquiryNotifications } from "../db/schema.ts";
import { extractD1Binding, type RuntimeEnvInput } from "./env.ts";
import { decodeNotificationRow, findInquiry, notificationColumns } from "./inquiries.ts";
import { sendInquiryEmail } from "./inquiry-email.ts";
import { nextTransition, staleClaimCutoff, type SendResult } from "./notification-policy.ts";

const BATCH_SIZE = 20;

/** The only values about a job that may be logged. */
interface JobLog {
  readonly job: string;
  readonly attempt?: number;
  readonly state?: string;
  readonly code?: string;
}

const logProblem = (message: string, details: JobLog) => Effect.logError(message, details);

/** One statement, so only one of several competing processors gets the attempt number. */
export async function claimNotification(
  db: AppDb,
  inquiryId: string,
  now: Date,
): Promise<number | undefined> {
  const [claimed] = await db
    .update(inquiryNotifications)
    .set({ state: "sending", attempts: sql`${inquiryNotifications.attempts} + 1`, claimedAt: now })
    .where(
      and(
        eq(inquiryNotifications.inquiryId, inquiryId),
        eq(inquiryNotifications.state, "pending"),
        lte(inquiryNotifications.nextAttemptAt, now),
      ),
    )
    .returning(notificationColumns);
  return claimed ? Result.getOrThrow(decodeNotificationRow(claimed)).attempts : undefined;
}

/** Stores nothing once the attempt has lost its claim, so a late answer changes no state. */
export async function storeResult(
  db: AppDb,
  inquiryId: string,
  attempt: number,
  result: SendResult,
  now: Date,
): Promise<JobLog | undefined> {
  const transition = nextTransition(result, attempt, now);
  const stored = await db
    .update(inquiryNotifications)
    .set(transition)
    .where(
      and(
        eq(inquiryNotifications.inquiryId, inquiryId),
        eq(inquiryNotifications.state, "sending"),
        eq(inquiryNotifications.attempts, attempt),
      ),
    )
    .returning({ inquiryId: inquiryNotifications.inquiryId });
  return stored.length > 0 && (transition.state === "failed" || transition.state === "uncertain")
    ? { job: inquiryId, attempt, state: transition.state, code: transition.lastError }
    : undefined;
}

/**
 * Makes one attempt if the job is due. Never rejects. If the database fails after the claim, the
 * job stays `sending` and becomes `uncertain`.
 */
export function deliverNotification(
  db: AppDb,
  env: RuntimeEnvInput,
  inquiryId: string,
): Promise<void> {
  return Effect.runPromise(
    Effect.gen(function* () {
      const attempt = yield* Effect.tryPromise(() => claimNotification(db, inquiryId, new Date()));
      if (attempt === undefined) return;

      const loaded = yield* Effect.result(Effect.tryPromise(() => findInquiry(db, inquiryId)));
      // Deleting an inquiry deletes its job.
      if (Result.isSuccess(loaded) && !loaded.success) return;
      const result: SendResult =
        Result.isSuccess(loaded) && loaded.success
          ? yield* sendInquiryEmail(env, loaded.success)
          : { type: "retryable", code: "INQUIRY_UNREADABLE" };

      const problem = yield* Effect.tryPromise(() =>
        storeResult(db, inquiryId, attempt, result, new Date()),
      );
      if (problem) yield* logProblem("Inquiry notification needs attention.", problem);
    }).pipe(
      // The cause stays out of the log because it may contain inquiry values.
      Effect.catch(() => logProblem("Inquiry notification was not processed.", { job: inquiryId })),
    ),
  );
}

/** Interrupted sends may have been accepted, so they need a person instead of another attempt. */
async function expireStaleClaims(db: AppDb, now: Date): Promise<readonly JobLog[]> {
  const expired = await db
    .update(inquiryNotifications)
    .set({ state: "uncertain", lastError: "INTERRUPTED" })
    .where(
      and(
        eq(inquiryNotifications.state, "sending"),
        lt(inquiryNotifications.claimedAt, staleClaimCutoff(now)),
      ),
    )
    .returning({
      job: inquiryNotifications.inquiryId,
      attempt: inquiryNotifications.attempts,
    });
  return expired.map(({ job, attempt }) => ({
    job,
    attempt,
    state: "uncertain",
    code: "INTERRUPTED",
  }));
}

/** Runs every five minutes. A rejection marks the scheduled run as failed in Cloudflare. */
export async function processDueNotifications(env: RuntimeEnvInput): Promise<void> {
  const d1 = extractD1Binding(env);
  if (!d1) throw new Error("Database unavailable");
  const db = createDb(d1);
  const now = new Date();

  const expired = await expireStaleClaims(db, now);
  const due = await db
    .select({ inquiryId: inquiryNotifications.inquiryId })
    .from(inquiryNotifications)
    .where(
      and(eq(inquiryNotifications.state, "pending"), lte(inquiryNotifications.nextAttemptAt, now)),
    )
    .orderBy(asc(inquiryNotifications.nextAttemptAt))
    .limit(BATCH_SIZE);

  await Effect.runPromise(
    Effect.gen(function* () {
      yield* Effect.forEach(expired, (job) =>
        logProblem("Inquiry notification needs attention.", job),
      );
      // One at a time, to stay below the provider's rate limit.
      yield* Effect.forEach(due, ({ inquiryId }) =>
        Effect.promise(() => deliverNotification(db, env, inquiryId)),
      );
    }),
  );
}
