import { AsyncLocalStorage } from "node:async_hooks";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as HttpTraceContext from "effect/http/HttpTraceContext";
import * as Headers from "effect/http/Headers";
import * as Logger from "effect/Logger";
import * as Option from "effect/Option";
import * as Tracer from "effect/Tracer";
import {
  allowedFields,
  describeError,
  describeStatus,
  isError,
  LogRecord,
  type RecordFields,
  type RecordLevel,
  type RecordMessage,
} from "./fields.ts";
import { RECORD_LOGGERS, useOutput, write } from "./logger.ts";

export interface Work {
  readonly kind: "request" | "job";
  readonly service: "website" | "api";
  readonly stage: unknown;
  readonly operation: string;
  readonly method?: string;
  readonly route?: string;
  /** A `traceparent` from our own website. Leave it out for requests from the internet. */
  readonly traceparent?: string | null;
}

interface Scope {
  readonly shared: RecordFields;
  readonly span: Tracer.Span;
  failure: Pick<RecordFields, "errorTag" | "errorCode"> | undefined;
}

/** Follows promises, so code that runs outside an effect finds its request as well. */
const scopes = new AsyncLocalStorage<Scope>();

function openScope({ service, stage, operation, traceparent }: Work): Scope {
  const span = new Tracer.NativeSpan({
    name: operation,
    parent: traceparent
      ? HttpTraceContext.w3c(Headers.fromRecordUnsafe({ traceparent }))
      : Option.none(),
    annotations: Context.empty(),
    links: [],
    startTime: 0n,
    kind: "server",
    sampled: true,
  });
  const shared = {
    service,
    stage: typeof stage === "string" ? stage.trim() : undefined,
    operation,
    traceId: span.traceId,
  };
  return { shared, span, failure: undefined };
}

/** Writes a record that carries the trace of the current request or job. */
export function writeRecord(
  level: RecordLevel,
  message: RecordMessage,
  fields: RecordFields = {},
): void {
  write(() => new LogRecord(level, message, { ...scopes.getStore()?.shared, ...fields }));
}

/** Adds the reason to the record of the current request or job. The first reason is kept. */
export function noteFailure(error: unknown, code?: string): void {
  const scope = scopes.getStore();
  if (scope) scope.failure ??= describeError(error, code);
}

/** Cloudflare logs an uncaught error with its message, so the original must not leave the Worker. */
class WithheldError extends Error {
  override readonly name = "WithheldError";
  constructor() {
    super("Failed. The log record with the same time has the reason.");
  }
}

/** Runs one request or job and writes one record about it. The answer is passed on as it is. */
export async function observe<A>(work: Work, run: () => Promise<A>): Promise<A> {
  const scope = openScope(work);
  const finish = (status: number | undefined, failed: boolean) => {
    const isProblem = failed || scope.failure !== undefined || (status ?? 0) >= 500;
    const message = isProblem
      ? (`${work.kind}Failed` as const)
      : (`${work.kind}Completed` as const);
    scopes.run(scope, () =>
      writeRecord(isProblem ? "Error" : "Info", message, {
        method: work.method,
        route: work.route,
        status,
        ...(status === undefined ? {} : describeStatus(status)),
        ...scope.failure,
      }),
    );
  };
  try {
    const result = await scopes.run(scope, run);
    finish(result instanceof Response ? result.status : undefined, false);
    return result;
  } catch (error) {
    scope.failure ??= describeError(error);
    finish(undefined, true);
    throw new WithheldError();
  }
}

/** The headers that carry a trace. Values from visitors are never used. */
const TRACE_HEADERS = [
  "traceparent",
  "tracestate",
  "baggage",
  "b3",
  "x-b3-traceid",
  "x-b3-spanid",
  "x-b3-parentspanid",
  "x-b3-sampled",
  "x-b3-flags",
];

/** Replaces any trace headers with the trace of the current request. */
export function setTraceHeaders(headers: globalThis.Headers): void {
  for (const name of TRACE_HEADERS) headers.delete(name);
  const scope = scopes.getStore();
  const traceparent = scope && HttpTraceContext.toHeaders(scope.span).traceparent;
  if (traceparent) headers.set("traceparent", traceparent);
}

/** What effects need to belong to the current request or job and to log through the allowlist. */
export function scopeContext(): Context.Context<never> {
  const loggers = Context.make(Logger.CurrentLoggers, RECORD_LOGGERS);
  const scope = scopes.getStore();
  return scope ? Context.add(loggers, Tracer.ParentSpan, scope.span) : loggers;
}

export type SpanName = `${Capitalize<string>}.${string}`;

/** Runs a service method in a span with its name. Attributes follow the same list as records. */
export const inSpan = <A, E, R>(
  name: SpanName,
  effect: Effect.Effect<A, E, R>,
  fields: RecordFields = {},
): Effect.Effect<A, E, R> => Effect.fn(name, { attributes: allowedFields(fields) })(() => effect)();

/** Where the original console is kept. A reload in local development runs this module again. */
const ORIGINAL = Symbol.for("@albatross/observability/console");

const isConsole = (value: unknown): value is Console =>
  typeof value === "object" && value !== null && "error" in value;

const CONSOLE_METHODS = ["debug", "info", "log", "warn", "error", "trace"] as const;

const copyConsole = (target: Console): Console => ({
  ...target,
  debug: target.debug.bind(target),
  info: target.info.bind(target),
  log: target.log.bind(target),
  warn: target.warn.bind(target),
  error: target.error.bind(target),
  trace: target.trace.bind(target),
});

/**
 * Libraries write whole errors to the console, and those can quote addresses and input. Call this
 * once when a Worker starts. From then on only the kind of error reaches the log. Local development
 * also shows the original.
 */
export function withholdLibraryOutput(target: Console = globalThis.console): void {
  try {
    const kept: unknown = Reflect.get(target, ORIGINAL);
    const original = isConsole(kept) ? kept : copyConsole(target);
    Reflect.set(target, ORIGINAL, original);
    useOutput(original);
    for (const name of CONSOLE_METHODS) {
      target[name] = (...values: readonly unknown[]) => {
        if (scopes.getStore()?.shared.stage === "dev") original[name](...values);
        const error = values.find(isError);
        const level = name === "error" ? "Error" : "Warn";
        writeRecord(level, "libraryOutput", error ? describeError(error) : {});
      };
    }
  } catch {
    // A runtime that protects its console must still start the Worker.
  }
}
