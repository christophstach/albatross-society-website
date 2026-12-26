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

Set `observability` on both Workers with logs at full sampling and traces at 10% in production and 100% on staging. Cloudflare records both outside the response. An OTLP exporter would need a vendor, a secret and extra flushing, which this small site does not yet justify.

### Share one logging layer

Put a source-only `packages/observability` module in both Workers. It provides `Logger.layer([Logger.consoleJson])` and one function that runs a request or job with `service`, `stage`, `operation`, `method`, `route`, `status` and `traceId`. Notification jobs add `jobId`, `attempt` and `errorCode`. The route is the pattern, such as `/api/media/:key`, so queries and identifiers from addresses are not recorded.

### Start traces at the website

The website removes incoming `traceparent`, `tracestate`, `baggage` and `b3` headers, starts a new trace, and sends its own `traceparent` to the API using `HttpTraceContext`. The API is private, so it can accept that value. Every log line includes the trace ID, which keeps correlation complete when a trace is not sampled.

### Name service methods

Wrap repository, auth, media, inquiry and notification methods in `Effect.fn("Service.method")`. Span attributes follow the same allowlist as logs.

### Allow fields instead of removing them

The logging function accepts only the listed fields. Failures record their tag and provider code, never the message, cause or input, because schema errors can quote submitted values. Filtering free text afterwards would miss cases.

Turn on invocation logs only if a staging check confirms they omit query strings from the Google callback. Otherwise set `invocationLogs: false`, because the callback address contains the authorization code.

## Risks / Trade-offs

- [Omitting messages makes some failures harder to diagnose] → Use specific error tags. Add safe fields deliberately.
- [Log volume could reach plan limits] → Write one record per API request and job. Review staging volume before production.
- [Library code may write to the console] → The strict lint rules forbid our own `console` use. Check Better Auth's logger and route it through the shared function.

## Migration Plan

Deploy to staging and confirm one failed request appears in both Workers with the same trace ID. Search those records for the synthetic contact details used in the test. Revert the commit to roll back.
