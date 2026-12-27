import {
  CreateInquiryPayloadSchema,
  UpdateInquiryPayloadSchema,
  type Inquiry,
  type InquiryListItem,
  type InquiryNotification,
  type InquiryStatus,
} from "@albatross/contracts/schemas";
import { desc, eq } from "drizzle-orm";
import { createSelectSchema } from "drizzle-orm/effect-schema";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type { AppDb } from "../db/client.ts";
import { inquiries, inquiryNotifications } from "../db/schema.ts";
import { DEFAULT_LOCALE, isLocale, normalizeLocale, type Locale } from "@albatross/web/i18n/config";
import {
  NotFoundError,
  StorageUnavailableError,
  ValidationError,
  validationErrorFromSchema,
} from "./errors.ts";
import { recordColumns, recordDecoder, repositoryEffect, StoredDateSchema } from "./records.ts";

export type { InquiryListItem, InquiryStatus };
export type InquiryRecord = Inquiry;

export interface CreateInquiryInput {
  readonly name: string;
  readonly email: string;
  readonly journeySlug: string | null;
  readonly groupSize: string;
  readonly preferredSeason: string;
  readonly message: string;
  readonly locale: Locale;
}

export interface UpdateInquiryInput {
  readonly status?: InquiryStatus;
  readonly adminNotes?: string;
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: string };

function normalizeCreateInquiry(
  decoded: Schema.Schema.Type<typeof CreateInquiryPayloadSchema>,
): CreateInquiryInput {
  const rawSlug = decoded.journeySlug ?? "";
  const rawLocale = decoded.locale ?? "";
  let locale: Locale = DEFAULT_LOCALE;
  if (rawLocale.length > 0) {
    locale = isLocale(rawLocale) ? rawLocale : (normalizeLocale(rawLocale) ?? DEFAULT_LOCALE);
  }

  return {
    name: decoded.name,
    email: decoded.email,
    journeySlug: rawSlug.length > 0 ? rawSlug : null,
    groupSize: decoded.groupSize ?? "",
    preferredSeason: decoded.preferredSeason ?? "",
    message: decoded.message ?? "",
    locale,
  };
}

export function decodeCreateInquiryEffect(
  raw: unknown,
): Effect.Effect<CreateInquiryInput, ValidationError> {
  return Schema.decodeUnknownEffect(CreateInquiryPayloadSchema)(raw).pipe(
    Effect.map(normalizeCreateInquiry),
    Effect.mapError(validationErrorFromSchema),
  );
}

export function decodeUpdateInquiryEffect(
  raw: unknown,
): Effect.Effect<UpdateInquiryInput, ValidationError> {
  return Schema.decodeUnknownEffect(UpdateInquiryPayloadSchema)(raw).pipe(
    Effect.map((decoded): UpdateInquiryInput => ({
      ...(decoded.status !== undefined ? { status: decoded.status } : {}),
      ...(decoded.adminNotes !== undefined ? { adminNotes: decoded.adminNotes } : {}),
    })),
    Effect.mapError(validationErrorFromSchema),
  );
}

export function validateCreateInquiryInput(raw: unknown): ValidationResult<CreateInquiryInput> {
  const result = Schema.decodeUnknownResult(CreateInquiryPayloadSchema)(raw);
  if (Result.isFailure(result)) {
    return { ok: false, error: validationErrorFromSchema(result.failure).message };
  }
  return { ok: true, data: normalizeCreateInquiry(result.success) };
}

export function validateUpdateInquiryInput(raw: unknown): ValidationResult<UpdateInquiryInput> {
  const result = Schema.decodeUnknownResult(UpdateInquiryPayloadSchema)(raw);
  if (Result.isFailure(result)) {
    return { ok: false, error: validationErrorFromSchema(result.failure).message };
  }
  const decoded = result.success;
  return {
    ok: true,
    data: {
      ...(decoded.status !== undefined ? { status: decoded.status } : {}),
      ...(decoded.adminNotes !== undefined ? { adminNotes: decoded.adminNotes } : {}),
    },
  };
}

export const InquiryRecordSchema = createSelectSchema(inquiries, {
  createdAt: StoredDateSchema,
  updatedAt: StoredDateSchema,
});

const inquiryColumns = recordColumns(inquiries);
const decodeInquiryRow = recordDecoder(inquiries, "id", InquiryRecordSchema);

function readInquiryRecord(stored: Record<string, unknown>): InquiryRecord {
  const row = Result.getOrThrow(decodeInquiryRow(stored));
  return {
    ...row,
    locale: isLocale(row.locale) ? row.locale : DEFAULT_LOCALE,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export const NotificationRecordSchema = createSelectSchema(inquiryNotifications, {
  nextAttemptAt: StoredDateSchema,
  claimedAt: Schema.NullOr(StoredDateSchema),
  sentAt: Schema.NullOr(StoredDateSchema),
});

export const notificationColumns = recordColumns(inquiryNotifications);
export const decodeNotificationRow = recordDecoder(
  inquiryNotifications,
  "inquiryId",
  NotificationRecordSchema,
);

/** An unreadable job must not hide the inquiry, so staff see it as unconfirmed. */
function readNotificationStatus(stored: Record<string, unknown>): InquiryNotification {
  return Result.match(decodeNotificationRow(stored), {
    onSuccess: ({ state, attempts, lastError }) => ({ state, attempts, lastError }),
    onFailure: () => ({ state: "uncertain", attempts: 0, lastError: "UNREADABLE_JOB" }),
  });
}

/** Stores the inquiry and its notification job in one transaction. */
export async function createInquiry(db: AppDb, input: CreateInquiryInput): Promise<InquiryRecord> {
  const now = new Date();
  const record = { ...input, id: crypto.randomUUID(), status: "new", adminNotes: "" } as const;

  await db.batch([
    db.insert(inquiries).values({ ...record, createdAt: now, updatedAt: now }),
    db
      .insert(inquiryNotifications)
      .values({ inquiryId: record.id, state: "pending", nextAttemptAt: now }),
  ]);

  const timestamp = now.toISOString();
  return { ...record, createdAt: timestamp, updatedAt: timestamp };
}

export async function findInquiry(db: AppDb, id: string): Promise<InquiryRecord | undefined> {
  const [row] = await db.select(inquiryColumns).from(inquiries).where(eq(inquiries.id, id));
  return row ? readInquiryRecord(row) : undefined;
}

export async function listInquiries(
  db: AppDb,
  status?: InquiryStatus,
): Promise<readonly InquiryListItem[]> {
  const rows = await db
    .select({ inquiry: inquiryColumns, notification: notificationColumns })
    .from(inquiries)
    .leftJoin(inquiryNotifications, eq(inquiryNotifications.inquiryId, inquiries.id))
    .where(status ? eq(inquiries.status, status) : undefined)
    .orderBy(desc(inquiries.createdAt));

  return rows.map(({ inquiry, notification }) =>
    Object.assign(readInquiryRecord(inquiry ?? {}), {
      notification: notification ? readNotificationStatus(notification) : null,
    }),
  );
}

export async function updateInquiry(
  db: AppDb,
  id: string,
  input: UpdateInquiryInput,
): Promise<InquiryRecord | undefined> {
  const now = new Date();
  const updates: {
    status?: InquiryStatus;
    adminNotes?: string;
    updatedAt: Date;
  } = {
    updatedAt: now,
  };

  if (input.status !== undefined) {
    updates.status = input.status;
  }
  if (input.adminNotes !== undefined) {
    updates.adminNotes = input.adminNotes;
  }

  const [updated] = await db
    .update(inquiries)
    .set(updates)
    .where(eq(inquiries.id, id))
    .returning(inquiryColumns);

  return updated ? readInquiryRecord(updated) : undefined;
}

export async function deleteInquiry(db: AppDb, id: string): Promise<boolean> {
  const deleted = await db
    .delete(inquiries)
    .where(eq(inquiries.id, id))
    .returning({ id: inquiries.id });

  return deleted.length > 0;
}

export interface InquiryRepositoryShape {
  readonly create: (
    input: CreateInquiryInput,
  ) => Effect.Effect<InquiryRecord, StorageUnavailableError>;
  readonly list: (
    status?: InquiryStatus,
  ) => Effect.Effect<readonly InquiryListItem[], StorageUnavailableError>;
  readonly update: (
    id: string,
    input: UpdateInquiryInput,
  ) => Effect.Effect<InquiryRecord, NotFoundError | StorageUnavailableError>;
  readonly remove: (id: string) => Effect.Effect<void, NotFoundError | StorageUnavailableError>;
}

export class InquiryRepository extends Context.Service<InquiryRepository, InquiryRepositoryShape>()(
  "@albatross/InquiryRepository",
) {}

export const InquiryRepositoryLive = (db: AppDb): Layer.Layer<InquiryRepository> =>
  Layer.succeed(InquiryRepository, {
    create: (input) => repositoryEffect("InquiryRepository.create", () => createInquiry(db, input)),
    list: (status) => repositoryEffect("InquiryRepository.list", () => listInquiries(db, status)),
    update: (id, input) =>
      repositoryEffect("InquiryRepository.update", () => updateInquiry(db, id, input)).pipe(
        Effect.flatMap((record) =>
          record
            ? Effect.succeed(record)
            : Effect.fail(new NotFoundError({ message: "Inquiry not found." })),
        ),
      ),
    remove: (id) =>
      repositoryEffect("InquiryRepository.remove", () => deleteInquiry(db, id)).pipe(
        Effect.flatMap((deleted) =>
          deleted ? Effect.void : Effect.fail(new NotFoundError({ message: "Inquiry not found." })),
        ),
      ),
  });
