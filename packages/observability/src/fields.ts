import { failureNameForStatus } from "@albatross/contracts/operations";

export type RecordLevel = "Info" | "Warn" | "Error";

/** Every sentence a record may contain. Values belong in the fields below. */
const MESSAGES = {
  requestCompleted: "Request completed.",
  requestFailed: "Request failed.",
  jobCompleted: "Job completed.",
  jobFailed: "Job failed.",
  notificationSent: "Inquiry notification was sent.",
  notificationDelayed: "Inquiry notification will be tried again.",
  notificationProblem: "Inquiry notification needs attention.",
  notificationNotProcessed: "Inquiry notification was not processed.",
  unreadableRow: "Stored row could not be read.",
  authProblem: "Sign-in library reported a problem.",
  libraryOutput: "A library wrote to the log. Its text was withheld.",
} as const;

export type RecordMessage = keyof typeof MESSAGES;

/**
 * Everything a record or span may contain. Add a field only if it can never hold what a traveler
 * or administrator typed, or who they are.
 */
export interface RecordFields {
  readonly service?: string | undefined;
  readonly stage?: string | undefined;
  readonly operation?: string | undefined;
  readonly method?: string | undefined;
  /** The pattern, such as `/api/media/:key`, never the address. */
  readonly route?: string | undefined;
  readonly status?: number | undefined;
  readonly traceId?: string | undefined;
  readonly jobId?: string | undefined;
  readonly attempt?: number | undefined;
  readonly jobState?: string | undefined;
  readonly errorTag?: string | undefined;
  readonly errorCode?: string | undefined;
  readonly table?: string | undefined;
  readonly recordId?: string | undefined;
}

const matches = (pattern: RegExp) => (value: unknown) =>
  typeof value === "string" && pattern.test(value);
const oneOf =
  (...values: readonly unknown[]) =>
  (value: unknown) =>
    values.includes(value);
const isCount = (value: unknown) => Number.isInteger(value) && Number(value) >= 0;

/** A second check at runtime. No pattern allows spaces, `@`, `=` or `?`. */
const ALLOWED: Readonly<Record<keyof RecordFields, (value: unknown) => boolean>> = {
  service: oneOf("website", "api"),
  stage: matches(/^[a-z0-9-]{1,30}$/),
  operation: matches(/^[A-Za-z]{1,40}$/),
  method: oneOf("GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "OTHER"),
  route: matches(/^(?:unmatched|\/[a-z0-9/:.-]{0,80})$/),
  status: isCount,
  traceId: matches(/^[0-9a-f]{32}$/),
  jobId: matches(/^[A-Za-z0-9-]{1,64}$/),
  attempt: isCount,
  jobState: oneOf("pending", "sending", "sent", "failed", "uncertain"),
  errorTag: matches(/^[A-Za-z][A-Za-z0-9_]{0,60}$/),
  errorCode: matches(/^[A-Z][A-Z0-9_]{1,60}$/),
  table: matches(/^[a-z_]{1,40}$/),
  recordId: matches(/^[A-Za-z0-9._-]{1,64}$/),
};

/** Copies the listed fields with a valid value. Anything else is left out. */
export function allowedFields(fields: RecordFields): Record<string, string | number> {
  const given = new Map<string, unknown>(Object.entries(fields));
  const kept: Record<string, string | number> = {};
  for (const [name, isAllowed] of Object.entries(ALLOWED)) {
    const value = given.get(name);
    if ((typeof value === "string" || typeof value === "number") && isAllowed(value)) {
      kept[name] = value;
    }
  }
  return kept;
}

export const ALLOWED_FIELDS: readonly string[] = Object.keys(ALLOWED);

/** The logger writes only instances of this class. */
export class LogRecord {
  readonly #entry: Readonly<Record<string, string | number>>;

  constructor(level: RecordLevel, message: RecordMessage, fields: RecordFields) {
    this.#entry = {
      level: level.toLowerCase(),
      message: MESSAGES[message],
      ...allowedFields(fields),
    };
  }

  toJSON(): Readonly<Record<string, string | number>> {
    return this.#entry;
  }
}

/** Also true for errors from another realm. Plain objects can be input, so they never count. */
export const isError = (value: unknown): value is Error =>
  value instanceof Error || Object.prototype.toString.call(value) === "[object Error]";

/** SQLite result codes that D1 puts into its messages. */
const SQLITE_CODE =
  /\bSQLITE_(?:AUTH|BUSY|CONSTRAINT|CORRUPT|ERROR|FULL|INTERRUPT|IOERR|LOCKED|MISMATCH|NOMEM|READONLY|TOOBIG)\b/;
const PROVIDER_CODE = /^(?:E|ERR|SQLITE|D1)_[A-Z_]{1,56}$/;

function providerCode(error: unknown, depth = 0): string | undefined {
  if (typeof error !== "object" || error === null || depth > 4) return undefined;
  if ("code" in error && typeof error.code === "string" && PROVIDER_CODE.test(error.code)) {
    return error.code;
  }
  const inCause = "cause" in error ? providerCode(error.cause, depth + 1) : undefined;
  if (inCause) return inCause;
  // Only a code from the fixed list is taken out of the message.
  return isError(error) ? SQLITE_CODE.exec(error.message)?.[0] : undefined;
}

function errorTag(error: unknown): string {
  if (typeof error !== "object" || error === null) return typeof error;
  if ("_tag" in error && typeof error._tag === "string") return error._tag;
  return isError(error) ? error.name : "object";
}

/** What may be said about an error. Its message, cause and input can quote submitted values. */
export function describeError(
  error: unknown,
  code?: string,
): Pick<RecordFields, "errorTag" | "errorCode"> {
  return { errorTag: errorTag(error), errorCode: code ?? providerCode(error) };
}

export function describeStatus(status: number): Pick<RecordFields, "errorTag"> {
  return { errorTag: failureNameForStatus(status) };
}
