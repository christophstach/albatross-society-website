import {
  describeError,
  inSpan,
  scopeContext,
  writeRecord,
  type RecordFields,
} from "@albatross/observability";
import { and, asc, eq, lt, lte, sql } from "drizzle-orm";
import { Effect, Result } from "effect";
import { createDb, type AppDb } from "../db/client.ts";
import { inquiryNotifications } from "../db/schema.ts";
import { extractD1Binding, type RuntimeEnvInput } from "./env.ts";
import { decodeNotificationRow, findInquiry, notificationColumns } from "./inquiries.ts";
import { StorageUnavailableError } from "./errors.ts";
import { sendInquiryEmail } from "./inquiry-email.ts";
import { nextTransition, staleClaimCutoff, type SendResult } from "./notification-policy.ts";

const BATCH_SIZE = 20;

/** What is recorded about one attempt. */
type JobLog = Pick<RecordFields, "jobId" | "attempt" | "jobState" | "errorCode">;

const DELIVERY = "deliverNotification";

function recordAttempt(job: JobLog): void {
  const { jobState } = job;
  const isProblem = jobState === "failed" || jobState === "uncertain";
  writeRecord(
    jobState === "sent" ? "Info" : isProblem ? "Error" : "Warn",
    jobState === "sent"
      ? "notificationSent"
      : isProblem
        ? "notificationProblem"
        : "notificationDelayed",
    { operation: DELIVERY, ...job },
  );
}

const tryDatabase = <A>(run: () => Promise<A>) =>
  Effect.tryPromise({ try: run, catch: (error) => error });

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
  return stored.length > 0
    ? {
        jobId: inquiryId,
        attempt,
        jobState: transition.state,
        errorCode: transition.lastError ?? undefined,
      }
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
  let attempt: number | undefined;
  const job = { jobId: inquiryId };
  return Effect.gen(function* () {
    const claimed = yield* inSpan(
      "Notifications.claim",
      tryDatabase(() => claimNotification(db, inquiryId, new Date())),
      job,
    );
    if (claimed === undefined) return;
    attempt = claimed;
    const current = { ...job, attempt: claimed };

    const loaded = yield* Effect.result(
      inSpan(
        "InquiryRepository.find",
        tryDatabase(() => findInquiry(db, inquiryId)),
        current,
      ),
    );
    // Deleting an inquiry deletes its job.
    if (Result.isSuccess(loaded) && !loaded.success) return;
    const result: SendResult =
      Result.isSuccess(loaded) && loaded.success
        ? yield* inSpan("Notifications.send", sendInquiryEmail(env, loaded.success), current)
        : { type: "retryable", code: "INQUIRY_UNREADABLE" };

    const stored = yield* inSpan(
      "Notifications.storeResult",
      tryDatabase(() => storeResult(db, inquiryId, claimed, result, new Date())),
      current,
    );
    if (stored) recordAttempt(stored);
  }).pipe(
    Effect.catch((error) =>
      Effect.sync(() => {
        const { errorTag, errorCode = "JOB_NOT_PROCESSED" } = describeError(error);
        writeRecord("Error", "notificationNotProcessed", {
          operation: DELIVERY,
          ...job,
          attempt,
          errorTag,
          errorCode,
        });
      }),
    ),
    (delivery) => inSpan("Notifications.deliver", delivery, job),
    Effect.provideContext(scopeContext()),
    Effect.runPromise,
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
      jobId: inquiryNotifications.inquiryId,
      attempt: inquiryNotifications.attempts,
    });
  return expired.map(({ jobId, attempt }) => ({
    jobId,
    attempt,
    jobState: "uncertain",
    errorCode: "INTERRUPTED",
  }));
}

/** Runs every five minutes. A rejection marks the scheduled run as failed in Cloudflare. */
export async function processDueNotifications(env: RuntimeEnvInput): Promise<void> {
  const d1 = extractD1Binding(env);
  if (!d1) throw new StorageUnavailableError({ message: "Database unavailable" });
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

  for (const job of expired) recordAttempt(job);
  // One at a time, to stay below the provider's rate limit.
  await Effect.forEach(due, ({ inquiryId }) =>
    Effect.promise(() => deliverNotification(db, env, inquiryId)),
  ).pipe(
    (deliveries) => inSpan("Notifications.processDue", deliveries),
    Effect.provideContext(scopeContext()),
    Effect.runPromise,
  );
}
