# Design

## Context

See proposal.md for motivation. The website Worker currently holds every binding. Beyond `/api/*`, four website paths use them directly: journey loading in `middleware.ts`, admin page protection in `auth.ts`, `sitemap.ts` and cover previews in `preview.ts`.

This change follows the write protection, notification and contract changes, and moves their code.

## Goals / Non-Goals

**Goals:**

- Put every credential behind one private Worker without changing public behavior.

**Non-Goals:**

- New operations, a public API, a separate deployment pipeline or data changes.

## Decisions

### Add `apps/api` with one Effect `HttpApi`

`@albatross/api` implements the contract from `@albatross/contracts` using `HttpApiBuilder` and `HttpRouter.toWebHandler`. Media streams and Better Auth responses use `handleRaw`, and so do operations with a body. Their handlers read it themselves with the shared schemas. Automatic decoding would answer 415 to content types that work today, change the messages, and read input before the session check. The server, database, auth and migration files move from `apps/web`, together with their tests. Services receive bindings per request because D1 handles cannot be reused across requests.

Two contract middlewares hold the shared checks. `Admission` runs first and applies origin, size and quota to every write. `AdminSession` then refuses everyone without a session. The server adds both to the contract, so callers do not see them.

The API needs the built-in journeys, media defaults, locales and one dictionary for fallbacks, seeding and mails. `apps/web/package.json` exports exactly these files. The website never imports the API.

The Worker is named `albatross-society-api`, or `albatross-society-api-staging` on staging and `albatross-society-api-dev` locally. It sets `workersDev: false` and has no domain or route.

### Forward the original request

The website passes `/api/*` and `/images/og/covers/*` to `env.API.fetch(request)`. The URL, `Origin`, cookies and `cf-connecting-ip` stay intact, so Better Auth, admission checks and rate limits keep working. No header is reserved for internal use, so none has to be removed. Redirects are passed to the browser and not followed. A failed binding call returns 503 with `no-store`.

Everything reachable through the binding is safe as a public request, with its own authorization. The API therefore needs no secret or special trust in the website.

### Use existing operations for rendering

| Website need          | API operation                                                 |
| --------------------- | ------------------------------------------------------------- |
| Journey pages         | `GET /api/journeys`                                           |
| Admin page protection | `GET /api/auth/me` with the visitor's cookies                 |
| Sitemap               | `GET /api/journeys`, with XML built by the website            |
| Cover preview         | The preview path, falling back to the static image on failure |

Admin protection treats anything except a valid 200 response as denied. Journey pages fall back to the built-in content. The sitemap then lists only static pages and built-in journeys, with `no-store`. Pages wait at most five seconds for the API.

Both Workers take their bindings from the entry argument instead of `cloudflare:workers`. This also lets `pnpm dev:web` start.

### Keep resource identities

`Database` and `MediaBucket` keep their Alchemy names. Only the Worker that binds them changes. `BetterAuthSecret` is now declared inside the `Api` effect. In Alchemy, a resource is identified by its namespace and ID. The property effects of a Worker or website add no namespace, so the secret keeps the name `BetterAuthSecret` in both places. A local run confirmed it: the plan showed no operation for the secret, and its instance ID stayed the same. Passing it from the website to the API instead would make each Worker depend on the other. The staging plan must confirm this before deployment.

Moving the migrations folder only updates the database settings. Alchemy recognizes applied migrations by folder name and content, so none runs again.

The email, image and rate-limit bindings, cron schedule and Google settings move to the API. The deployment checks for required configuration remain. The website keeps its assets, the API connection and the public site settings. Alchemy removes its old cron and secrets because they are no longer declared.

### Run both Workers locally

`pnpm dev` starts both through Alchemy and keeps port 8787. `pnpm dev:web` has no API and uses the built-in content.

## Risks / Trade-offs

- [Pages wait for one more internal call] → Service bindings avoid the public network. Compare staging response times before and after.
- [Old and new schedules overlap during deployment] → Claims are exclusive, so only one sends.
- [Website and API versions differ briefly] → The contract tolerates added fields. Alchemy deploys the API first because the website depends on it.
- [Moving many files hides behavior changes] → Move files in one commit without edits, then convert handlers in groups with the existing tests.

## Migration Plan

1. Obtain approval for the binding and architecture change. Save the public responses of the current staging site for comparison.
2. Run `pnpm infra:plan` for staging. Stop if it replaces or deletes the database, bucket or auth secret.
3. Deploy the API and website together. Check public pages, sign-in, media, one inquiry and the schedule.
4. Repeat for production after separate confirmation.

To roll back, redeploy the previous commit. It restores the website's bindings to the same resources and removes the API Worker. No data migration is involved. Rolling back only the website version in the dashboard also works, because a version keeps its bindings. The schedule then stays with the API.
