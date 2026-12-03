import { desc, eq } from "drizzle-orm";
import type { AppDb } from "../db/client.ts";
import { inquiries, type InquiryRow, type InquiryStatus } from "../db/schema.ts";
import { DEFAULT_LOCALE, isLocale, normalizeLocale, type Locale } from "../i18n/config.ts";

export type { InquiryStatus };

export interface InquiryRecord {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly journeySlug: string | null;
  readonly groupSize: string;
  readonly preferredSeason: string;
  readonly message: string;
  readonly locale: Locale;
  readonly status: InquiryStatus;
  readonly adminNotes: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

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

const MAX_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 200;
const MAX_SLUG_LENGTH = 80;
const MAX_GROUP_SIZE_LENGTH = 80;
const MAX_PREFERRED_SEASON_LENGTH = 120;
const MAX_MESSAGE_LENGTH = 4000;
const MAX_ADMIN_NOTES_LENGTH = 4000;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VALID_INQUIRY_STATUSES: ReadonlySet<string> = new Set<InquiryStatus>([
  "new",
  "contacted",
  "archived",
]);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toIsoString(value: Date | number | string): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return new Date(value).toISOString();
}

function parseOptionalString(
  value: unknown,
  fieldName: string,
  maxLength: number,
): ValidationResult<string> {
  if (value === undefined || value === null) {
    return { ok: true, data: "" };
  }
  if (typeof value !== "string") {
    return { ok: false, error: `${fieldName} must be a string.` };
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    return { ok: false, error: `${fieldName} must be at most ${maxLength} characters.` };
  }
  return { ok: true, data: trimmed };
}

export function validateCreateInquiryInput(raw: unknown): ValidationResult<CreateInquiryInput> {
  if (!isPlainObject(raw)) {
    return { ok: false, error: "Inquiry payload must be a JSON object." };
  }

  if (typeof raw.name !== "string") {
    return { ok: false, error: "name is required and must be a string." };
  }
  const name = raw.name.trim();
  if (name.length === 0) {
    return { ok: false, error: "name must not be empty." };
  }
  if (name.length > MAX_NAME_LENGTH) {
    return { ok: false, error: `name must be at most ${MAX_NAME_LENGTH} characters.` };
  }

  if (typeof raw.email !== "string") {
    return { ok: false, error: "email is required and must be a string." };
  }
  const email = raw.email.trim();
  if (email.length === 0 || email.length > MAX_EMAIL_LENGTH || !EMAIL_PATTERN.test(email)) {
    return {
      ok: false,
      error: `email must be a valid email address of at most ${MAX_EMAIL_LENGTH} characters.`,
    };
  }

  let journeySlug: string | null = null;
  if (raw.journeySlug !== undefined && raw.journeySlug !== null) {
    if (typeof raw.journeySlug !== "string") {
      return { ok: false, error: "journeySlug must be a string." };
    }
    const trimmedSlug = raw.journeySlug.trim();
    if (trimmedSlug.length > 0) {
      if (trimmedSlug.length > MAX_SLUG_LENGTH || !SLUG_PATTERN.test(trimmedSlug)) {
        return { ok: false, error: "journeySlug must be a valid slug." };
      }
      journeySlug = trimmedSlug;
    }
  }

  const groupSize = parseOptionalString(raw.groupSize, "groupSize", MAX_GROUP_SIZE_LENGTH);
  if (!groupSize.ok) return groupSize;

  const preferredSeason = parseOptionalString(
    raw.preferredSeason,
    "preferredSeason",
    MAX_PREFERRED_SEASON_LENGTH,
  );
  if (!preferredSeason.ok) return preferredSeason;

  const message = parseOptionalString(raw.message, "message", MAX_MESSAGE_LENGTH);
  if (!message.ok) return message;

  let locale: Locale = DEFAULT_LOCALE;
  if (raw.locale !== undefined && raw.locale !== null) {
    if (typeof raw.locale !== "string") {
      return { ok: false, error: "locale must be a string." };
    }
    const trimmedLocale = raw.locale.trim();
    if (isLocale(trimmedLocale)) {
      locale = trimmedLocale;
    } else {
      locale = normalizeLocale(trimmedLocale) ?? DEFAULT_LOCALE;
    }
  }

  return {
    ok: true,
    data: {
      name,
      email,
      journeySlug,
      groupSize: groupSize.data,
      preferredSeason: preferredSeason.data,
      message: message.data,
      locale,
    },
  };
}

export function validateUpdateInquiryInput(raw: unknown): ValidationResult<UpdateInquiryInput> {
  if (!isPlainObject(raw)) {
    return { ok: false, error: "Inquiry update payload must be a JSON object." };
  }

  let status: InquiryStatus | undefined;
  if (raw.status !== undefined) {
    if (typeof raw.status !== "string" || !VALID_INQUIRY_STATUSES.has(raw.status)) {
      return { ok: false, error: 'status must be "new", "contacted", or "archived".' };
    }
    status = raw.status as InquiryStatus;
  }

  let adminNotes: string | undefined;
  if (raw.adminNotes !== undefined) {
    if (typeof raw.adminNotes !== "string") {
      return { ok: false, error: "adminNotes must be a string." };
    }
    if (raw.adminNotes.length > MAX_ADMIN_NOTES_LENGTH) {
      return {
        ok: false,
        error: `adminNotes must be at most ${MAX_ADMIN_NOTES_LENGTH} characters.`,
      };
    }
    adminNotes = raw.adminNotes;
  }

  if (status === undefined && adminNotes === undefined) {
    return { ok: false, error: "At least one of status or adminNotes must be provided." };
  }

  return {
    ok: true,
    data: {
      ...(status !== undefined ? { status } : {}),
      ...(adminNotes !== undefined ? { adminNotes } : {}),
    },
  };
}

function rowToInquiryRecord(row: InquiryRow): InquiryRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    journeySlug: row.journeySlug,
    groupSize: row.groupSize,
    preferredSeason: row.preferredSeason,
    message: row.message,
    locale: isLocale(row.locale) ? row.locale : DEFAULT_LOCALE,
    status: row.status,
    adminNotes: row.adminNotes,
    createdAt: toIsoString(row.createdAt),
    updatedAt: toIsoString(row.updatedAt),
  };
}

export async function createInquiry(db: AppDb, input: CreateInquiryInput): Promise<InquiryRecord> {
  const now = new Date();
  const id = crypto.randomUUID();

  const [inserted] = await db
    .insert(inquiries)
    .values({
      id,
      name: input.name,
      email: input.email,
      journeySlug: input.journeySlug,
      groupSize: input.groupSize,
      preferredSeason: input.preferredSeason,
      message: input.message,
      locale: input.locale,
      status: "new",
      adminNotes: "",
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  if (inserted) {
    return rowToInquiryRecord(inserted);
  }

  const timestamp = now.toISOString();
  return {
    id,
    name: input.name,
    email: input.email,
    journeySlug: input.journeySlug,
    groupSize: input.groupSize,
    preferredSeason: input.preferredSeason,
    message: input.message,
    locale: input.locale,
    status: "new",
    adminNotes: "",
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export async function listInquiries(
  db: AppDb,
  status?: InquiryStatus,
): Promise<readonly InquiryRecord[]> {
  const rows = status
    ? await db
        .select()
        .from(inquiries)
        .where(eq(inquiries.status, status))
        .orderBy(desc(inquiries.createdAt))
    : await db.select().from(inquiries).orderBy(desc(inquiries.createdAt));

  return rows.map(rowToInquiryRecord);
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

  const [updated] = await db.update(inquiries).set(updates).where(eq(inquiries.id, id)).returning();

  return updated ? rowToInquiryRecord(updated) : undefined;
}

export async function deleteInquiry(db: AppDb, id: string): Promise<boolean> {
  const deleted = await db
    .delete(inquiries)
    .where(eq(inquiries.id, id))
    .returning({ id: inquiries.id });

  return deleted.length > 0;
}
