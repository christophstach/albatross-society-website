# Albatross Society Website

Web application and admin platform for **Albatross Society**, a travel consulting company offering curated private golf and cultural journeys across Iberia.

## Tech Stack

- **Monorepo & Runtime:** `pnpm@12` ESM workspace (`apps/web`, `apps/api`, `packages/contracts`, `packages/ui`, `infra`), Node 24 (`>=22.22.0`)
- **UI & SSR:** [SolidJS 2](https://www.solidjs.com/) (`solid-js`, `@solidjs/web` with `useHead`, `@solidjs/vite-plugin` in Start mode)
- **Routing:** [TanStack Solid Router v2](https://tanstack.com/router) (`@tanstack/solid-router`, `@tanstack/router-plugin`, auto code-splitting, `routeTree.gen.ts`)
- **Bundler & Hosting:** [Vite 8](https://vite.dev/) Environment API + [Alchemy v2](https://alchemy.run/) (`Cloudflare.Website.Vite`, `@alchemy.run/cloudflare`, `@alchemy.run/frontend-frameworks`) deployed to Cloudflare Workers with D1, R2, Images, and Email Service
- **Backend & Auth:** [Effect v4](https://effect.website/) (`effect/Schema`, typed services/layers, tagged errors), Drizzle ORM (`apps/api/drizzle/`) and Better Auth (Google OAuth admin auth) in a private API Worker
- **Styling & Fonts:** Pure layered CSS custom properties (`packages/ui/src/styles/**`), documented in [DESIGN.md](./DESIGN.md), with self-hosted Fontsource variable fonts (`Newsreader` and `Inter`)
- **Internationalization (i18n):** Zero-dependency localization in `apps/web/src/i18n/**` supporting English (`en`), Simplified Chinese (`zh-Hans`), and Traditional Chinese (`zh-Hant`)
- **Quality & Testing:** TypeScript 7 + `@effect/tsgo`, type-aware `oxlint` (`oxlint-tsgolint`, strict categories + `jsx-a11y`), `oxfmt`, Vitest 5, `@solidjs/testing-library`, and automated `axe-core` WCAG route checks

## Prerequisites

- **Node.js** `>=22.22.0`
- **pnpm** `12` (enable via `corepack enable`)
- **Cloudflare Authentication** (for infrastructure plans and deployments):
  - Configure an Alchemy Cloudflare profile:

    ```bash
    pnpm exec alchemy profile edit
    ```

  - Or copy `.env.example` to `.env` and set `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, and optional stage/site/domain variables (`ALCHEMY_STAGE`, `SITE_URL`, `VITE_SITE_URL`, `CUSTOM_DOMAIN`). Never commit `.env`.

## Getting Started

```bash
pnpm install
cp .env.example .env
pnpm dev
```

Verify formatting, linting, types, tests, and the production build:

```bash
pnpm check
```

## Project Structure

```text
.
├── apps/api/               # Private API Worker: data, media, mail, sign-in and schedule
│   ├── drizzle/            # Committed D1 migrations, one folder each
│   └── src/
│       ├── worker.ts       # Worker entry: API, preview images and scheduled notifications
│       ├── db/             # Drizzle tables and seed
│       └── server/         # Services, validation, Better Auth and the API handlers
├── apps/web/               # SolidJS 2 + TanStack Router web app and admin workspace
│   ├── public/             # Static assets, _headers, robots.txt, manifest, favicons, OG images
│   ├── src/
│   │   ├── Document.tsx    # Root HTML shell (SSR lang, Fontsource preloads, nonce script)
│   │   ├── App.tsx         # Root TanStack <RouterProvider />
│   │   ├── router.tsx      # TanStack Solid Router factory
│   │   ├── worker.ts       # Deployed Worker entry, which passes on its bindings
│   │   ├── middleware.ts   # Nonce CSP, security/noindex headers, /robots.txt, admin pages, API forwarding
│   │   ├── routes/         # TanStack file-based routes (en, zh-hans, zh-hant, admin)
│   │   ├── pages/          # Shared page components & axe-core WCAG tests
│   │   ├── lib/            # SeoHead (useHead), SEO/JSON-LD helpers, client stores
│   │   ├── i18n/           # Zero-dependency i18n (en, zh-Hans, zh-Hant)
│   │   └── server/         # API connection, admin page protection, sitemap and previews
│   ├── vite.config.ts      # Vite 8 + TanStack Router plugin + Solid Start
│   └── vitest.config.ts    # Vitest 5: unit and integration test groups
├── packages/contracts/     # Source-only API contract shared by the browser and both Workers
├── packages/observability/ # Source-only log records and traces for both Workers, never for browsers
├── packages/ui/            # Source-only design tokens, @layer CSS cascade, and UI primitives
├── infra/
│   └── alchemy.run.ts      # Alchemy v2 both Workers, D1, R2, Images and Email
├── DESIGN.md               # Design system tokens, prose guidance, and component spec (`@google/design.md`)
├── .oxlintrc.json          # Type-aware Oxlint rules (strict categories + jsx-a11y)
├── .oxfmtrc.json           # Oxfmt formatting configuration
└── renovate.json           # Automated dependency update groups and release age policies
```

## Scripts

| Command                 | Description                                                                 |
| ----------------------- | --------------------------------------------------------------------------- |
| `pnpm dev`              | Start local Alchemy + `workerd` dev server with live Worker bindings        |
| `pnpm dev:web`          | Start local Vite + SolidJS SSR dev server with built-in content and no API  |
| `pnpm build`            | Build production client and SSR bundles (`apps/web/dist/`)                  |
| `pnpm preview`          | Preview the built production app locally                                    |
| `pnpm infra:plan`       | Preview Cloudflare infrastructure changes with Alchemy                      |
| `pnpm infra:dev`        | Run Alchemy infrastructure in dev mode (`workerd`)                          |
| `pnpm deploy`           | Deploy both Workers and Cloudflare resources via Alchemy                    |
| `pnpm destroy`          | Destroy Alchemy-managed Cloudflare resources                                |
| `pnpm db:generate`      | Generate a D1 migration from schema changes                                 |
| `pnpm check`            | Run `format:check`, `lint`, `lint:design`, `typecheck`, `test`, and `build` |
| `pnpm format`           | Format files with `oxfmt`                                                   |
| `pnpm format:check`     | Check formatting with `oxfmt --check`                                       |
| `pnpm lint`             | Type-aware lint with `oxlint --type-aware --deny-warnings`                  |
| `pnpm lint:design`      | Validate `DESIGN.md` with `@google/design.md` (`designmd lint`)             |
| `pnpm lint:fix`         | Auto-fix lint issues with `oxlint --type-aware --fix`                       |
| `pnpm typecheck`        | Run strict TypeScript 7 + `@effect/tsgo` checks across workspaces           |
| `pnpm test`             | Run every unit and integration test                                         |
| `pnpm test:unit`        | Run unit tests: pure logic in Node without jsdom, database or server        |
| `pnpm test:integration` | Run database, route, component, hydration and `axe-core` WCAG tests         |

Files named `*.integration.test.ts(x)` are integration tests. Any other `*.test.ts(x)` file is a unit test.

While developing, use `pnpm test:unit` for logic and run a single file for anything rendered, with its path relative to `apps/web`. Run `pnpm check` before finishing.

```bash
pnpm --filter @albatross/web exec vitest run <path>       # one test file
pnpm --filter @albatross/web exec vitest --project unit   # watch the unit tests
```

## CI/CD (GitHub Actions)

Open **Actions → [Deploy](./.github/workflows/deploy.yml) → Run workflow**. Choose `main`, select `production` (default) or `staging` and click **Run workflow**. Manual deployments work even when automatic deployments are paused.

[CI](./.github/workflows/ci.yml) runs `pnpm check`, which includes a build, on pull requests and never deploys. Deploy runs the same check once per push to `main` and once per manual run, and deploys only if it passes. Pushes to `main` deploy staging unless paused, and the check still runs while paused. Only a manual run on `main` can deploy production.

| Alchemy stage | Website Worker                      | Private API Worker              | D1 database                    | R2 bucket                         |
| ------------- | ----------------------------------- | ------------------------------- | ------------------------------ | --------------------------------- |
| `production`  | `albatross-society-website`         | `albatross-society-api`         | `albatross-society-db`         | `albatross-society-media`         |
| `staging`     | `albatross-society-website-staging` | `albatross-society-api-staging` | `albatross-society-db-staging` | `albatross-society-media-staging` |

The website forwards `/api/*` and `/images/og/covers/*` to the API through a service binding. The API has no domain, route, workers.dev address or preview address. If it does not answer, public pages show the built-in journeys, `/api/*` returns 503, previews use the static image and admin pages redirect to sign-in.

Both stages use the `albatross-society-website` stack with separate Cloudflare state, databases, buckets and generated Better Auth secrets. Staging starts with its own migrations and no production accounts or uploads. Its deployment summary links to the staging site after checking live bindings.

Keep shared repository variables under **Settings → Secrets and variables → Actions**. Under **Settings → Environments**, configure `staging` and `production` for deployments from `main` only. The deploy job selects the matching environment. Pushes use staging when enabled.

### Secrets

Set all four deployment secrets separately as **environment secrets** in both `staging` and `production`, and avoid repository-level copies because GitHub falls back to repository secrets when an environment secret is missing:

- `CLOUDFLARE_API_TOKEN` — Create a separate Account API Token per stage (`albatross-society-github-staging` and `albatross-society-github-production`) scoped to the `albatross-society` account with Account Settings **Read**, Workers Scripts **Edit**, D1 **Edit**, Workers R2 Storage **Edit**, and Secrets Store **Edit** (for Alchemy's remote `Cloudflare.state()` store), plus Zone **Read** and Workers Routes **Edit** scoped to the `albatross-society.com` zone for custom domains.
- `CLOUDFLARE_ACCOUNT_ID` — The target account's 32-character hexadecimal ID.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` — Each environment’s Google OAuth web client. Alchemy binds both as secrets of the API Worker. Keep them out of source control, build logs and `VITE_*` variables.

### Variables

- `SITE_URL` and `CUSTOM_DOMAIN` — Set production to `https://albatross-society.com` and `albatross-society.com`. Each deployment uses the selected stage’s origin for the Vite build, Worker and Better Auth.
- `STAGING_CUSTOM_DOMAIN` — Leave unset to discover the Cloudflare account’s existing `workers.dev` subdomain. Once the zone is ready, set this to `staging.albatross-society.com` and redeploy staging to bind that hostname. Staging pages request no indexing.
- `ADMIN_EMAILS` — Comma-separated subset of the [two approved addresses](apps/api/src/server/approved-admins.ts). Removing an address blocks access at the next deployment, including existing sessions. Adding any other address cannot grant access.
- `DEPLOY_PAUSED` — Set to `true` to pause automatic staging deployments. Checks and manual deployments remain available.

### Deployment safeguards

Deployments run directly via `alchemy deploy --stage <stage> --yes --no-input` against the remote `Cloudflare.state()` store. Both `staging` (`staging.albatross-society.com`) and `production` (`albatross-society.com`) keep isolated Alchemy state, D1 databases, R2 buckets, and Worker secrets. Never run `alchemy destroy` on `production` or `staging`.

## Database migrations

The tables are defined in `apps/api/src/db/schema.ts` and `apps/api/src/db/auth.ts`. Each migration is a folder in `apps/api/drizzle/` named `<timestamp>_<name>`, with the SQL in `migration.sql` and the resulting schema in `snapshot.json`. The first seven have no snapshot because they predate Drizzle Kit v1. `history.sha256` lists the eight files that were moved into folders.

To change the schema, edit the table definitions, then generate and review the SQL:

```bash
pnpm db:generate --name <name>
```

Commit the whole folder. Without schema changes, the command writes nothing. Drizzle Kit v1 leaves `NOT NULL` out of text primary keys, so add it to the SQL of a new table before the first deployment. Stop and get approval before deploying SQL that drops, renames or rebuilds a table or column.

Alchemy applies pending folders in name order when it deploys or when `pnpm dev` starts. It records each name and content hash in the `drizzle_migrations` table. Never edit or delete an applied `migration.sql`, because the next deployment would stop. This command checks the moved files:

```bash
(cd apps/api/drizzle && sha256sum -c history.sha256)
```

### Recovery

- If a migration fails on staging, do not deploy production. Fix the SQL if the migration was not recorded. Otherwise add a new migration.
- To undo application code, roll back only the Worker versions in the Cloudflare dashboard. Check whether the website and the API must go back together. Redeploying an older commit fails once a newer migration is applied, because that commit lacks its folder.
- Before a production migration, record a D1 Time Travel restore point. Restoring it discards everything written since, including inquiries, so get approval first.
- If a stored row does not match its schema, the API Worker logs `Stored row could not be read.` with `table` and `recordId`. Public pages use built-in content or leave the row out, and admin requests for it return 503.

## Administrator authentication

Better Auth stores users, accounts, sessions and verification data in the existing D1 database. Alchemy applies SQL migrations from `apps/api/drizzle/`, generates a random `BETTER_AUTH_SECRET` once per stage and preserves it in state. Keep that state private and persistent. Alchemy binds the generated value as a secret of the API Worker. Keep its Alchemy ID, because a new one would sign out every administrator. Production uses `SITE_URL` as `BETTER_AUTH_URL`.

The only sign-in provider is Google. The first successful login creates a new administrator if Google verifies the email and that exact address appears in both the [approved list](apps/api/src/server/approved-admins.ts) and `ADMIN_EMAILS`. Every session check enforces the same allowlist.

### OAuth configuration

In the [Google Cloud console](https://console.cloud.google.com/auth/clients), create a separate Web application client for each environment and register its corresponding authorized redirect URI.

| Environment  | Redirect URI                                                                                                                                                                                                   |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local Worker | `http://localhost:8787/api/auth/callback/google`                                                                                                                                                               |
| Staging      | Use `https://albatross-society-website-staging.albatross-society.workers.dev/api/auth/callback/google`. With the optional custom domain, use `https://staging.albatross-society.com/api/auth/callback/google`. |
| Production   | `https://albatross-society.com/api/auth/callback/google`                                                                                                                                                       |

For local sign-in, set `ADMIN_EMAILS`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in an ignored `.env`. Run `pnpm dev` (or `pnpm infra:dev`) and open `http://localhost:8787/admin/login`. Plain `pnpm dev:web` has no API.

### Migration and verification

1. Configure the GitHub secrets and enabled admins. Deploy staging. Migration `0005_google_only_auth` clears all prior users, accounts, sessions, verification records and rate limits in the target database. Journeys, media and inquiries remain intact.
2. Verify that anonymous visits to `/admin` redirect to sign-in and `/api/auth/me` returns 401. Test sign-in with both approved admins, reload the dashboard, inspect journeys, media and inquiries, then sign out. Verify that the session stops working and an unlisted account cannot register. Check cancellation and retry.
3. Before deploying production, confirm the production redirect URI and D1 backup, then select `production` in **Deploy**.
4. Repeat the checks in production, verify public pages and monitor Worker errors. If rollback is necessary, coordinate recovery of the previous database schema and matching Worker. Reconcile later business data before restoring a backup. Preserve Alchemy state.

## Inquiry notifications

Before deploying either stage, onboard the sending domain for `concierge@albatross-society.com` in Cloudflare Email Service and verify the destination defined by `inquiryRecipient` in `apps/api/src/server/approved-admins.ts`. Preserve existing inbound mail routing. Alchemy restricts the `INQUIRY_EMAIL` Worker binding to that one destination. Enable the recipient in `ADMIN_EMAILS` for dashboard access.

Both stages send live notifications. Test with synthetic contact details on staging and check the inbox, Reply-To and View Inquiry link after signing in. The website confirms the D1 save independently of delivery.

Each new inquiry is saved together with one job in `inquiry_notifications`. The API makes the first attempt right after the submission. Every five minutes, the API Worker's `scheduled` handler processes up to 20 due jobs, including any that were never attempted.

| Result                                                                                                                                                           | Job state   | What happens next                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------ |
| Cloudflare returns a message ID                                                                                                                                  | `sent`      | Nothing                                                            |
| `E_RATE_LIMIT_EXCEEDED`, `E_DAILY_LIMIT_EXCEEDED`, `E_EMAIL_SENDING_NOT_READY`, `E_INTERNAL_SERVER_ERROR`, `MAIL_BINDING_MISSING` or `INQUIRY_UNREADABLE`        | `pending`   | Retry after 1 min, 5 min, 30 min, 2 h, 8 h and 24 h, then `failed` |
| Any other Cloudflare code, or `INVALID_MESSAGE`                                                                                                                  | `failed`    | No retry                                                           |
| No answer within 10 seconds (`TIMEOUT`), no code (`UNKNOWN_ERROR`), no message ID (`MESSAGE_ID_MISSING`), or interrupted for more than 5 minutes (`INTERRUPTED`) | `uncertain` | No retry, because the email may have arrived                       |

The admin inquiry list marks these two outcomes:

- **Notification unconfirmed:** Search the mailbox for the traveler's name. Whether or not the email arrived, handle the inquiry from the list and update its status.
- **Notification failed:** No email was sent. Handle the inquiry from the list and fix the cause shown by the code.

Every attempt is also logged with only the job ID, attempt, state and code. The job ID is the inquiry ID. There is no resend button. Inquiries from before this feature have no job and are never sent again. The code `UNREADABLE_JOB` means the job row itself is damaged.

`pnpm dev` simulates mail and writes each message to `infra/.alchemy/local/email/`. It also runs the schedule. To run it at once, open `http://localhost:8787/cdn-cgi/local/scheduled`.

## Finding a failed request or job

Both Workers write one JSON record per request, scheduled run and notification attempt. In the Cloudflare dashboard, open **Workers & Pages → the Worker → Observability**. To search both Workers at once, use the account-wide **Observability** page. Records are kept for at most seven days.

| Question                                 | Filter                                                       |
| ---------------------------------------- | ------------------------------------------------------------ |
| What failed?                             | `level = error`                                              |
| What failed in one operation?            | `operation = createInquiry` and `level = error`              |
| What happened during one request or job? | `traceId = <value from any of its records>`, in both Workers |
| What happened to one notification?       | `jobId = <inquiry ID>`                                       |
| Did the schedule run?                    | `operation = processDueNotifications`                        |
| Why did a sign-in fail?                  | `operation = googleCallback` and `level = error`             |

Start with the failed record, copy its `traceId` and search for it without any other filter. A record with `service = website` and one with `service = api` then show the same request. `errorCode = API_UNAVAILABLE` means that the website got no usable answer from the API, so an API record can be missing. A page can answer 200 and still have `level = error`, because it used its built-in content.

Records contain only these fields: `level`, `message`, `service`, `stage`, `operation`, `method`, `route`, `status`, `traceId`, `jobId`, `attempt`, `jobState`, `errorTag`, `errorCode`, `table` and `recordId`. They never contain addresses, input, error messages or people. `A library wrote to the log. Its text was withheld.` stands for output of a dependency. To see such text, reproduce the problem with `pnpm dev`.

Write records only with `writeRecord` or `noteFailure` from `@albatross/observability`. Before adding a field to `packages/observability/src/fields.ts`, make sure that it can't hold anything a visitor typed. Cloudflare's invocation logs and traces are off in `infra/alchemy.run.ts`, because they record visitors' browsers, locations and addresses. Don't turn them on in the dashboard.

## Write protection

Before running a POST, PUT, PATCH or DELETE handler, the API checks its origin, size and rate limit. Rejected requests change nothing and return `{ "error": "…" }`.

| Status | Reason                                                                                  |
| ------ | --------------------------------------------------------------------------------------- |
| 403    | `Origin` is missing or differs from `BETTER_AUTH_URL`                                   |
| 413    | The body exceeds the size limit, whether or not its length was declared                 |
| 429    | The quota is used up. `Retry-After` is 60 seconds                                       |
| 503    | The rate limiter is unavailable or, outside local development, the client IP is missing |

| Group     | Operations                 | Requests per minute and IP | Size limit      |
| --------- | -------------------------- | -------------------------: | --------------- |
| `inquiry` | Create inquiry             |                          5 | 32 KiB          |
| `auth`    | Sign-in, logout            |                         10 | 4 KiB           |
| `admin`   | JSON updates and deletions |                         60 | 512 KiB         |
| `upload`  | Media upload               |                         20 | 10 MiB + 64 KiB |

Quotas live in `apps/api/src/server/rate-limits.ts` and size limits in `apps/api/src/server/api/admission.ts`. Cloudflare counts approximately and separately in each location. Better Auth also limits sign-in to 5 attempts per minute. Rate-limit namespace IDs are shared across the Cloudflare account, so each stage and group has its own ID in `apps/api/src/server/deployment.ts`.

An inquiry also needs an empty `website` field and `elapsedMs` of at least 3000, otherwise it returns 400. Inquiry pages left open from before this change must be reloaded before they can send.

## Contributor & Agent Guidelines

See [AGENTS.md](./AGENTS.md) for architecture conventions, accessibility/SEO requirements, and workflow governance. Claude Code users automatically inherit these rules via [CLAUDE.md](./CLAUDE.md).
