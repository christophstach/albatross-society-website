# Albatross Society Website

Web application and admin platform for **Albatross Society**, a travel consulting company offering curated private golf and cultural journeys across Iberia.

[AGENTS.md](./AGENTS.md) describes the architecture, the packages and the rules for code, tests and approvals. [DESIGN.md](./DESIGN.md) describes the design system. This file covers setup, deployment, environments and recovery.

## Getting started

You need Node.js `>=22.22.0` (GitHub Actions uses 24) and pnpm 12, which `corepack enable` provides.

```bash
pnpm install
pnpm dev
```

`pnpm dev` runs both Workers at `http://localhost:8787` with a local database, bucket and mail simulation. It needs no Cloudflare access.

For local sign-in, copy `.env.example` to `.env` and fill in `ADMIN_EMAILS`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. The project does not read this file by itself, so load it into the shell first:

```bash
set -a; . ./.env; set +a
pnpm dev
```

## Commands

| Command                 | Description                                                                      |
| ----------------------- | -------------------------------------------------------------------------------- |
| `pnpm dev`              | Run both Workers locally. `pnpm infra:dev` does the same                         |
| `pnpm dev:web`          | Run only the website with Vite, with built-in content, no API and no sign-in     |
| `pnpm build`            | Build the website into `apps/web/dist/`                                          |
| `pnpm preview`          | Serve that build locally, also without the API                                   |
| `pnpm db:generate`      | Generate a D1 migration from schema changes                                      |
| `pnpm check`            | Run `format:check`, `lint`, `lint:design`, `typecheck`, `test` and `build`       |
| `pnpm format`           | Format files. `pnpm format:check` only checks                                    |
| `pnpm lint`             | Type-aware lint without warnings. `pnpm lint:fix` applies safe fixes             |
| `pnpm lint:design`      | Check the tokens, references and contrast in `DESIGN.md`                         |
| `pnpm typecheck`        | Type-check every workspace                                                       |
| `pnpm test`             | Run every test                                                                   |
| `pnpm test:unit`        | Run unit tests only                                                              |
| `pnpm test:integration` | Run database, route, component, hydration and accessibility tests                |
| `pnpm infra:plan`       | Show infrastructure changes. Needs Cloudflare access, see below                  |
| `pnpm deploy`           | Deploy with Alchemy. Use the GitHub workflow instead, see below                  |
| `pnpm destroy`          | Delete Alchemy-managed resources. [AGENTS.md](./AGENTS.md#delivery) restricts it |

`pnpm db:studio` does not work yet, because `apps/api/drizzle.config.ts` names no database.

`pnpm infra:plan` needs `--stage staging` or `--stage production` and, in the shell, the variables that the [Deploy workflow](./.github/workflows/deploy.yml) sets for that stage. Instead of `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`, you can use an Alchemy profile:

```bash
pnpm --filter @albatross/infra exec alchemy profile edit
```

## Deployment

| Event                                                   | What happens                                                                                   |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Pull request                                            | [CI](./.github/workflows/ci.yml) runs `pnpm check`                                             |
| Push to `main`                                          | [Deploy](./.github/workflows/deploy.yml) runs `pnpm check`, then deploys staging unless paused |
| **Actions → Deploy → Run workflow**, stage `production` | The same check, then production. Works only from `main`                                        |
| **Actions → Deploy → Run workflow**, stage `staging`    | The same check, then staging. Works from any branch                                            |

`production` is preselected in the manual form, so check the stage before you start. Manual runs also work while automatic deployments are paused.

The GitHub environment `production` accepts only `main`. The environment `staging` has no branch restriction. A ruleset on `main` blocks force-pushes and deletion and requires the check. Maintainers can bypass it, so a direct push is checked only after it has landed, but still before staging is deployed.

Production changes only with a manual run, so it can be behind `main` and staging. On 27 December 2026 it still runs the release of 21 December: one Worker without the private API, write protection, stored notification jobs and the log records described below. The next production deployment adds them. Inquiry pages that are open at that moment must be reloaded before they can send.

Staging runs all of this, but these checks by hand are still open there: Google sign-in and sign-out, admin data, image upload, mail delivery and the new log records. The unticked tasks in `openspec/changes/*/tasks.md` list the details.

| Alchemy stage | Website Worker                      | Private API Worker              | D1 database                    | R2 bucket                         |
| ------------- | ----------------------------------- | ------------------------------- | ------------------------------ | --------------------------------- |
| `production`  | `albatross-society-website`         | `albatross-society-api`         | `albatross-society-db`         | `albatross-society-media`         |
| `staging`     | `albatross-society-website-staging` | `albatross-society-api-staging` | `albatross-society-db-staging` | `albatross-society-media-staging` |

The website forwards `/api/*` and `/images/og/covers/*` to the API through a service binding. The API has no domain, route, workers.dev address or preview address. If it does not answer, public pages show the built-in journeys, `/api/*` returns 503, previews use the static image and admin pages redirect to sign-in.

Both stages use the `albatross-society-website` stack, but have their own Alchemy state in Cloudflare, database, bucket and Better Auth secret. Staging has no production accounts or uploads.

### Secrets

Set these four as **environment secrets** in both `staging` and `production`. Don't add repository-level copies, because GitHub falls back to them when an environment secret is missing.

- `CLOUDFLARE_API_TOKEN` — A separate Account API Token per stage, limited to this account. It needs Account Settings **Read**, Workers Scripts **Edit**, D1 **Edit**, Workers R2 Storage **Edit** and Secrets Store **Edit** (for Alchemy's state), plus Zone **Read** and Workers Routes **Edit** for the `albatross-society.com` zone.
- `CLOUDFLARE_ACCOUNT_ID` — The target account.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` — The Google OAuth web client of the stage. Alchemy passes both to the API Worker as secrets.

### Variables

These are repository variables, except `STAGING_CUSTOM_DOMAIN`, which belongs to the `staging` environment.

- `SITE_URL` and `CUSTOM_DOMAIN` — Production only: `https://albatross-society.com` and `albatross-society.com`.
- `STAGING_CUSTOM_DOMAIN` — `staging.albatross-society.com`, which is also used when it is unset. The deployment stops for any other value.
- `ADMIN_EMAILS` — Comma-separated subset of the [two approved addresses](apps/api/src/server/approved-admins.ts), for both stages. Removing an address blocks access at the next deployment, including existing sessions. Any other address has no effect.
- `DEPLOY_PAUSED` — `true` pauses automatic staging deployments. Checks still run.

### Before and after a deployment

Before production, record a D1 Time Travel restore point and confirm the production redirect URI below. After either stage:

1. Verify that `/admin` redirects to sign-in and `/api/auth/me` returns 401 without a session.
2. Sign in with each enabled administrator, reload the dashboard and open journeys, media and inquiries. Sign out and verify that the session no longer works.
3. Verify that an unlisted Google account cannot sign in, and that sign-in can be cancelled and repeated.
4. Open the public pages and look for failed requests in the logs.

## Database migrations

The tables are defined in `apps/api/src/db/schema.ts` and `apps/api/src/db/auth.ts`. Each migration is a folder in `apps/api/drizzle/` named `<timestamp>_<name>`, with the SQL in `migration.sql` and the resulting schema in `snapshot.json`. The first seven have no snapshot because they predate Drizzle Kit v1.

To change the schema, edit the table definitions and generate the SQL. Without schema changes, the command writes nothing. [AGENTS.md](./AGENTS.md#effect-ts--alchemy-conventions) has the rules for reviewing and committing it.

```bash
pnpm db:generate --name <name>
```

Alchemy applies pending folders in name order when it deploys or when `pnpm dev` starts, before it updates the Workers. It records each name and content hash in the `drizzle_migrations` table. It stops if a recorded file was changed or is missing, or if a new folder sorts before a recorded one.

`history.sha256` lists the eight files that were moved into folders. This command checks them:

```bash
(cd apps/api/drizzle && sha256sum -c history.sha256)
```

## Recovery

Rolling back Workers and restoring a database need Cloudflare access with Workers Scripts **Edit** and D1 **Edit**. Starting a deployment needs write access to this repository, and changing `DEPLOY_PAUSED` needs access to its settings.

### A migration failed

The Workers were not updated, so the previous release keeps running. Don't deploy production.

1. In the Cloudflare dashboard, open the D1 database of the stage and look for the folder name in `drizzle_migrations`.
2. If it is missing, compare the tables with the SQL. The local D1 undoes a failed migration as a whole, but Alchemy does not guarantee this on Cloudflare. If a part remains, repair the tables first, within the approval rules in [AGENTS.md](./AGENTS.md#delivery). Then fix `migration.sql` and deploy again.
3. If it is recorded, leave the file unchanged and add a new migration that corrects it.

### A release is bad

1. Fastest: roll back the Worker version in the Cloudflare dashboard. Check whether the website and the API must go back together. On staging, first set `DEPLOY_PAUSED` to `true`, or the next push replaces the version. Database changes stay.
2. Then revert the commits on `main`, but keep every applied migration folder, and deploy as usual. Deploying an older commit instead stops if it lacks an applied folder.
3. If data was damaged, a D1 Time Travel restore point can bring it back. This discards everything written since, including inquiries, and needs approval.

If a stored row does not match its schema, the API Worker logs `Stored row could not be read.` with `table` and `recordId`. Public pages use built-in content or leave the row out, and admin requests for it return 503.

### A notification is unconfirmed or failed

The admin inquiry list marks both. Nothing is sent again, and there is no resend button.

- **Notification unconfirmed:** The email may have arrived. Search the mailbox for the traveler's name. Either way, handle the inquiry from the list and update its status.
- **Notification failed:** No email was sent. Handle the inquiry from the list and fix the cause shown by the code. `UNREADABLE_JOB` appears as unconfirmed and means that the job row itself is damaged.

## Administrator authentication

Better Auth stores users, accounts and sessions in D1. Alchemy generates `BETTER_AUTH_SECRET` once per stage and keeps it in its state, so keep that state private and don't delete it. Deployed stages use their `SITE_URL` as `BETTER_AUTH_URL`.

The only sign-in provider is Google. The first successful login creates a new administrator if Google verifies the email and that exact address appears in both the [approved list](apps/api/src/server/approved-admins.ts) and `ADMIN_EMAILS`. Every session check enforces the same allowlist.

### OAuth configuration

In the [Google Cloud console](https://console.cloud.google.com/auth/clients), create a separate Web application client for each environment and register its corresponding authorized redirect URI.

| Environment  | Redirect URI                                                     |
| ------------ | ---------------------------------------------------------------- |
| Local Worker | `http://localhost:8787/api/auth/callback/google`                 |
| Staging      | `https://staging.albatross-society.com/api/auth/callback/google` |
| Production   | `https://albatross-society.com/api/auth/callback/google`         |

## Inquiry notifications

Both stages send live mail to the one address `inquiryRecipient` in `apps/api/src/server/approved-admins.ts`. In Cloudflare Email Service, the sending domain must be set up and that address verified. Keep the existing routing of incoming mail. To open inquiries, the recipient must also be in `ADMIN_EMAILS`.

Test on staging with made-up contact details. Check the inbox, Reply-To and the View Inquiry link after signing in. The website confirms a saved inquiry whether or not the mail was sent.

Each new inquiry is saved together with one job in `inquiry_notifications`. The API makes the first attempt right after the submission. Every five minutes, the API Worker's `scheduled` handler processes up to 20 due jobs, including any that were never attempted.

| Result                                                                                                                                                           | Job state   | What happens next                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------ |
| Cloudflare returns a message ID                                                                                                                                  | `sent`      | Nothing                                                            |
| `E_RATE_LIMIT_EXCEEDED`, `E_DAILY_LIMIT_EXCEEDED`, `E_EMAIL_SENDING_NOT_READY`, `E_INTERNAL_SERVER_ERROR`, `MAIL_BINDING_MISSING` or `INQUIRY_UNREADABLE`        | `pending`   | Retry after 1 min, 5 min, 30 min, 2 h, 8 h and 24 h, then `failed` |
| Any other Cloudflare code, or `INVALID_MESSAGE`                                                                                                                  | `failed`    | No retry                                                           |
| No answer within 10 seconds (`TIMEOUT`), no code (`UNKNOWN_ERROR`), no message ID (`MESSAGE_ID_MISSING`), or interrupted for more than 5 minutes (`INTERRUPTED`) | `uncertain` | No retry, because the email may have arrived                       |

[Recovery](#a-notification-is-unconfirmed-or-failed) says what to do about the last two. Every attempt is logged with only the job ID, attempt, state and code. The job ID is the inquiry ID. Inquiries from before this feature have no job and are never sent.

`pnpm dev` simulates mail and writes each message to `infra/.alchemy/local/email/`. It also runs the schedule. To run it at once, open `/cdn-cgi/local/scheduled` at the API address that `pnpm dev` prints, normally `http://localhost:1337`.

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

Cloudflare's own invocation logs and traces are off on purpose. [AGENTS.md](./AGENTS.md#logs) says why.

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

An inquiry also needs an empty `website` field and `elapsedMs` of at least 3000, otherwise it returns 400.
