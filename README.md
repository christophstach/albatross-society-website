# Albatross Society Website

Web application boilerplate for **Albatross Society**, a travel consulting company offering curated golf tours.

## Tech Stack

- **UI & SSR:** [SolidJS 2](https://www.solidjs.com/) (`solid-js`, `@solidjs/web`, `@solidjs/vite-plugin` in Start mode, `@solidjs/router`, `@solidjs/meta`, `filesystem-routing`)
- **Server & Edge Bundling:** [Nitro v3](https://v3.nitro.build/) (`cloudflare-module` preset outputting `.output/server/index.mjs` + `.output/public`)
- **Infrastructure & Effect Runtime:** [Effect-TS v4](https://effect.website/) + [Alchemy](https://alchemy.run/) (`@alchemy.run/cloudflare` in `alchemy.run.ts`)
- **Styling:** Layered vanilla CSS custom properties (`src/styles/**`) with light/dark, reduced-motion, and forced-colors support
- **Internationalization (i18n):** Zero-dependency localization in `src/i18n/**` supporting English (`en`), Simplified Chinese (`zh-Hans`), and Traditional Chinese (`zh-Hant`) with file-based localized routes, SSR `<html lang>`, `hreflang` alternates, and `Intl` formatters
- **Testing & Tooling:** Vitest, `@solidjs/testing-library`, TypeScript, `oxlint` (with strict `jsx-a11y`), `oxfmt`, Vite 8, `pnpm` 12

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
pnpm build
```

## Project Structure

```text
.
├── alchemy.run.ts          # Effect-TS + Alchemy Cloudflare infrastructure
├── vite.config.ts          # Vite 8 + SolidJS 2 Start + Nitro v3 (cloudflare-module)
├── vitest.config.ts        # Vitest + SolidJS testing setup
├── file-routes.d.ts        # Generated virtual:file-routes types (tracked so fresh clones pass pnpm typecheck)
├── .oxlintrc.json          # Oxlint rules (including jsx-a11y)
├── .oxfmtrc.json           # Oxfmt formatting configuration
├── public/
│   └── robots.txt          # Crawler directives including the Sitemap: directive
└── src/
    ├── Document.tsx        # Root HTML shell (dynamic SSR lang, metadata, hydration script, body)
    ├── App.tsx             # Root router, default <SeoHead />, skip-to-content link, <main>, and <Loading>
    ├── router.ts           # Filesystem router setup
    ├── middleware.ts       # Server middleware
    ├── env.d.ts            # Ambient TypeScript declarations
    ├── i18n/
    │   ├── config.ts       # Locale registry (en, zh-Hans, zh-Hant), URL prefixes, Accept-Language negotiation
    │   ├── dictionaries/
    │   │   ├── en.ts       # English dictionary
    │   │   ├── zh-Hans.ts  # Simplified Chinese dictionary
    │   │   ├── zh-Hant.ts  # Traditional Chinese dictionary
    │   │   └── index.ts    # Dictionary exports & typed lookup
    │   ├── translator.ts   # Typed interpolation and Intl date/number/currency formatters
    │   ├── context.tsx     # SSR-safe <I18nProvider> and useI18n() hook
    │   ├── index.ts        # Public i18n entrypoint
    │   └── i18n.test.tsx   # i18n unit tests
    ├── lib/
    │   ├── seo.ts          # SEO metadata, canonical URL, and JSON-LD helpers
    │   ├── SeoHead.tsx     # Page-level <SeoHead> component
    │   └── seo.test.ts     # SEO unit tests
    ├── server/
    │   ├── env.ts          # Typed server environment configuration
    │   └── env.test.ts     # Server environment unit and type tests
    ├── styles/
    │   ├── index.css       # Entry stylesheet importing all layers
    │   ├── layers.css      # @layer reset, tokens, base, components, utilities
    │   ├── reset.css       # Baseline reset and prefers-reduced-motion defaults
    │   ├── tokens.primitives.css # Primitive tokens (including CJK font stacks & line-height)
    │   ├── tokens.semantic.css # Semantic tokens (light/dark, forced-colors, reduced-motion)
    │   ├── base.css        # Base element, typography (with CJK :lang rules), and :focus-visible styles
    │   └── a11y.css        # Accessibility utilities (.sr-only, .sr-only-focusable, .skip-link)
    └── routes/
        ├── index.tsx       # Home route (en)
        ├── index.test.tsx  # Home route tests
        ├── zh-hans/
        │   └── index.tsx   # Localized Simplified Chinese home route
        ├── zh-hant/
        │   └── index.tsx   # Localized Traditional Chinese home route
        ├── [...404].tsx    # 404 fallback route
        └── sitemap.xml.ts  # Dynamic XML sitemap endpoint with localized hreflang alternates
```

> Note: `@solidjs/meta@2` uses Solid's built-in head registry without a provider, so `src/App.tsx` renders default `<SeoHead />` directly alongside the skip-to-content link, `<main>`, and `<Loading>` boundary.

## Scripts

| Command           | Description                                                           |
| ----------------- | --------------------------------------------------------------------- |
| `pnpm dev`        | Start the local Vite development server with SolidJS SSR              |
| `pnpm build`      | Build the production app and Cloudflare Worker bundle into `.output/` |
| `pnpm preview`    | Preview the built production app locally                              |
| `pnpm infra:plan` | Preview Cloudflare infrastructure changes with Alchemy                |
| `pnpm infra:dev`  | Run Alchemy infrastructure in dev mode                                |
| `pnpm deploy`     | Deploy the Worker and Cloudflare resources via Alchemy                |
| `pnpm destroy`    | Destroy Alchemy-managed Cloudflare resources                          |
| `pnpm check`      | Run `fmt:check`, `lint`, `typecheck`, and `test` in sequence          |
| `pnpm fmt`        | Format files with `oxfmt`                                             |
| `pnpm fmt:check`  | Check formatting with `oxfmt --check`                                 |
| `pnpm lint`       | Lint codebase with `oxlint`                                           |
| `pnpm lint:fix`   | Auto-fix lint issues with `oxlint --fix`                              |
| `pnpm typecheck`  | Run `tsc --noEmit`                                                    |
| `pnpm test`       | Run tests with Vitest                                                 |

## CI/CD (GitHub Actions)

Open **Actions → [Deploy](./.github/workflows/deploy.yml) → Run workflow**. Choose `main`, select `production` (default) or `staging` and click **Run workflow**. Manual deployments work even when automatic deployments are paused.

Every run includes `pnpm check` and a production build. Pull requests targeting `main` only run checks. Pushes to `main` deploy staging unless paused. Only a manual run on `main` can deploy production.

| Alchemy stage | Worker                              | D1 database                    | R2 bucket                         |
| ------------- | ----------------------------------- | ------------------------------ | --------------------------------- |
| `production`  | `albatross-society-website`         | `albatross-society-db`         | `albatross-society-media`         |
| `staging`     | `albatross-society-website-staging` | `albatross-society-db-staging` | `albatross-society-media-staging` |

Both stages use the `albatross-society-website` stack with separate Cloudflare state, databases, buckets and generated Better Auth secrets. Staging starts with its own migrations and no production accounts or uploads. Its deployment summary links to the staging site after checking live bindings.

Keep shared repository variables under **Settings → Secrets and variables → Actions**. Under **Settings → Environments**, configure `staging` and `production` for deployments from `main` only. The deploy job selects the matching environment. Pushes use staging when enabled.

### Secrets

Set all four deployment secrets separately as **environment secrets** in both `staging` and `production`, and avoid repository-level copies because GitHub falls back to repository secrets when an environment secret is missing:

- `CLOUDFLARE_API_TOKEN` — Create a separate Account API Token per stage (`albatross-society-github-staging` and `albatross-society-github-production`) scoped to the `albatross-society` account with Account Settings **Read**, Workers Scripts **Edit**, D1 **Edit**, Workers R2 Storage **Edit**, and Secrets Store **Edit** (for Alchemy's remote `Cloudflare.state()` store), plus Zone **Read** and Workers Routes **Edit** scoped to the `albatross-society.com` zone for custom domains.
- `CLOUDFLARE_ACCOUNT_ID` — The target account's 32-character hexadecimal ID.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` — Each environment’s Google OAuth web client. Alchemy binds both as Worker secrets. Keep them out of source control, build logs and `VITE_*` variables.

### Variables

- `SITE_URL` and `CUSTOM_DOMAIN` — Set production to `https://albatross-society.com` and `albatross-society.com`. Each deployment uses the selected stage’s origin for the Vite build, Worker and Better Auth.
- `STAGING_CUSTOM_DOMAIN` — Leave unset to discover the Cloudflare account’s existing `workers.dev` subdomain. Once the zone is ready, set this to `staging.albatross-society.com` and redeploy staging to bind that hostname. Staging pages request no indexing.
- `ADMIN_EMAILS` — Comma-separated subset of the [two approved addresses](src/server/approved-admins.ts). Removing an address blocks access at the next deployment, including existing sessions. Adding any other address cannot grant access.
- `DEPLOY_PAUSED` — Set to `true` to pause automatic staging deployments. Checks and manual deployments remain available.

### Deployment safeguards

Production deployments verify the original Worker, database, media and authentication identities before and after deployment. Keep the legacy `prod` state for these checks and recovery. Never deploy or destroy `prod`.

The workflow checks the Alchemy plan and applies it under the same state lease. It rejects creation in production and rejects replacement, deletion and adoption in either environment. If verification fails, inspect resource ownership before retrying. Verify public DNS and the custom domain separately.

## Administrator authentication

Better Auth stores users, accounts, sessions and verification data in the existing D1 database. Alchemy applies SQL migrations from `drizzle/`, generates a random `BETTER_AUTH_SECRET` once per stage and preserves it in state. Keep that state private and persistent. Alchemy binds the generated value as a Worker secret. Production uses `SITE_URL` as `BETTER_AUTH_URL`.

The only sign-in provider is Google. The first successful login creates a new administrator if Google verifies the email and that exact address appears in both the [approved list](src/server/approved-admins.ts) and `ADMIN_EMAILS`. Every session check enforces the same allowlist.

### OAuth configuration

In the [Google Cloud console](https://console.cloud.google.com/auth/clients), create a separate Web application client for each environment and register its corresponding authorized redirect URI.

| Environment  | Redirect URI                                                                                                                                                                                                   |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local Worker | `http://localhost:8787/api/auth/callback/google`                                                                                                                                                               |
| Staging      | Use `https://albatross-society-website-staging.albatross-society.workers.dev/api/auth/callback/google`. With the optional custom domain, use `https://staging.albatross-society.com/api/auth/callback/google`. |
| Production   | `https://albatross-society.com/api/auth/callback/google`                                                                                                                                                       |

For local sign-in, set `ADMIN_EMAILS`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in an ignored `.env`. Run `pnpm infra:dev` and open `http://localhost:8787/admin/login`. Plain `pnpm dev` lacks the Worker bindings.

### Migration and verification

1. Configure the GitHub secrets and enabled admins. Deploy staging. Migration `0005_google_only_auth.sql` clears all prior users, accounts, sessions, verification records and rate limits in the target database. Journeys, media and inquiries remain intact.
2. Verify that anonymous visits to `/admin` redirect to sign-in and `/api/auth/me` returns 401. Test sign-in with both approved admins, reload the dashboard, inspect journeys, media and inquiries, then sign out. Verify that the session stops working and an unlisted account cannot register. Check cancellation and retry.
3. Before the first production migration, record the current Worker version and make a private, recoverable backup of production D1. Confirm the production redirect URI. Select `production` in **Deploy** and check the first migration box only after staging sign-in and the backup succeed.
4. Repeat the checks in production, verify public pages and monitor Worker errors. If rollback is necessary, coordinate recovery of the previous database schema and matching Worker. Reconcile later business data before restoring a backup. Preserve Alchemy state.

## Inquiry notifications

Before deploying either stage, onboard the sending domain for `concierge@albatross-society.com` in Cloudflare Email Service and verify the destination defined by `inquiryRecipient` in `src/server/approved-admins.ts`. Preserve existing inbound mail routing. Alchemy restricts the `INQUIRY_EMAIL` Worker binding to that one destination. Enable the recipient in `ADMIN_EMAILS` for dashboard access.

Both stages send live notifications. Test with synthetic contact details on staging and check the inbox, Reply-To and View Inquiry link after signing in. The website confirms the D1 save independently of delivery. If an alert is missing, check the admin inquiry list and Worker logs. Failed sends are logged without customer data and are not retried.

## Contributor & Agent Guidelines

See [AGENTS.md](./AGENTS.md) for architecture conventions, accessibility/SEO requirements, and workflow governance. Claude Code users automatically inherit these rules via [CLAUDE.md](./CLAUDE.md).
