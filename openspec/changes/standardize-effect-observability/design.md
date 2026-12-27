# Design

## Context

See proposal.md for motivation. Alchemy enables Workers Logs by default, but the stack does not declare it. Effect logging appears only in the notification code, and no service methods have named spans. This change follows `extract-private-api-worker`, so it covers both Workers once.

## Goals / Non-Goals

**Goals:**

- Follow one request or job across both Workers in Cloudflare's own tools.

**Non-Goals:**

- External trace export, dashboards, alerts, analytics or visitor tracking.

## Decisions

### Declare platform observability

Set `observability` on both Workers, equally on staging and production: logs at full sampling, `invocationLogs: false`, `redactQueryString: true` and traces off. Changing these settings updates the Workers and replaces nothing.

Cloudflare's automatic traces were planned at 10% in production and 100% on staging, but they can't meet the privacy requirement. For every request they record `url.full`, the browser, the city, region and network of the visitor, and for media the object keys and custom metadata, which include original file names. `redactQueryString` is documented to remove query strings from logs and traces, which would cover the authorization code, but nothing removes the other values. Trace IDs in the records provide the correlation instead.

Invocation logs stay off because they contain the address and headers of each request, and the address of the Google callback contains the authorization code. `redactQueryString` stays on as a second protection, because the documentation doesn't say which request details Cloudflare attaches to other log lines.

An OTLP exporter would need a vendor, a secret and extra flushing, which this small site does not yet justify.

### Share one logging layer

Put a source-only `packages/observability` module in both Workers. `observe` runs a request or job and writes one record with `service`, `stage`, `operation`, `method`, `route`, `status` and `traceId`. Notification attempts add `jobId`, `attempt`, `jobState` and `errorCode`. Failures add `errorTag` and `errorCode`. Unreadable rows add `table` and `recordId`. The route is the pattern, such as `/api/media/:key`, so queries and identifiers from addresses are not recorded.

The logger is Effect's leveled console logger with its own format instead of `Logger.consoleJson`, which prints any message, annotation and cause. It writes only `LogRecord` values and replaces everything else with a fixed sentence.

The current request is kept in `AsyncLocalStorage`, because repositories, Better Auth and the website's middleware run as promises outside an effect.

### Start traces at the website

The website removes incoming `traceparent`, `tracestate`, `baggage` and `b3` headers, starts a new trace, and sends its own `traceparent` to the API using `HttpTraceContext`. The API is private, so it can accept that value. Every log line includes the trace ID.

### Name service methods

Run repository, auth, media, inquiry and notification methods in `Effect.fn("Service.method")`. Span attributes follow the same allowlist as logs. The spans exist only inside the Worker, because platform traces are off. Effect's own request span is disabled, because it holds the whole address and all headers. Don't connect the spans with Alchemy's `Cloudflare.Telemetry()`, which copies error messages into the trace.

### Allow fields instead of removing them

The logging function accepts only the listed fields and checks each value against a pattern without spaces or `@`. Failures record their tag and provider code, never the message, cause or input, because schema errors can quote submitted values. The only thing read from a message is a SQLite code from a fixed list, because D1 reports it nowhere else. Filtering free text afterwards would miss cases.

### Withhold what libraries print

Solid, the router and Better Auth print whole errors to the console. Better Auth gets our logger, which maps its messages to fixed codes. Both Workers also replace the console methods when they start, so any other output becomes a record with only the kind of error. Local development shows the original as well. An error that leaves a Worker is replaced by one with a fixed message, because Cloudflare logs uncaught errors with their message.

## Risks / Trade-offs

- [Omitting messages makes some failures harder to diagnose] → Use specific error tags. Add safe fields deliberately.
- [Log volume could reach plan limits] → Write one record per request and Worker, scheduled run and notification attempt. Review staging volume before production.
- [Without platform traces there are no timings per step] → Accept it. Records show where a request failed, not how long it took.

## Migration Plan

Deploy to staging and confirm one failed request appears in both Workers with the same trace ID. Search those records for the synthetic contact details used in the test. Revert the commit to roll back.
