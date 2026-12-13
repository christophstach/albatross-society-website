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

Configure the repository under **Settings → Secrets and variables → Actions**.

### Secrets

- `CLOUDFLARE_API_TOKEN` — Scope the token to the target account. Grant Workers Scripts, D1 and R2 edit permissions, plus Account Settings and Secrets Store permissions for Alchemy's remote `Cloudflare.state()` store. When binding a custom domain, also grant permission to read the target zone and manage the Worker domain there.
- `CLOUDFLARE_ACCOUNT_ID` — The target account's 32-character hexadecimal ID.

### Variables

- `SITE_URL` and `CUSTOM_DOMAIN` — Set production to `https://albatross-society.com` and `albatross-society.com`. Each deployment uses the selected stage’s origin for the Vite build, Worker and Better Auth.
- `STAGING_CUSTOM_DOMAIN` — Leave unset to discover the Cloudflare account’s existing `workers.dev` subdomain. Once the zone is ready, set this to `staging.albatross-society.com` and redeploy staging to bind that hostname. Staging pages request no indexing.
- `ADMIN_EMAILS` — Comma-separated subset of the [two approved addresses](src/server/approved-admins.ts). Removing an address blocks access at the next deployment, including existing sessions. Adding any other address cannot grant access.
- `DEPLOY_PAUSED` — Set to `true` to pause automatic staging deployments. Checks and manual deployments remain available.

### Deployment safeguards

Production deployments run separately from admin provisioning and verify the original Worker, database, media and authentication identities before and after deployment. Keep the legacy `prod` state for these checks and recovery. Never deploy or destroy `prod`.

The workflow checks the Alchemy plan and applies it under the same state lease. It rejects creation in production and rejects replacement, deletion and adoption in either environment. If verification fails, inspect resource ownership before retrying. Verify public DNS and the custom domain separately.

## Administrator authentication

Better Auth stores users, accounts, sessions and verification data in the existing D1 database. Alchemy applies SQL migrations from `drizzle/`, generates a random `BETTER_AUTH_SECRET` once per stage and preserves it in state. Keep that state private and persistent. Alchemy binds the generated value as a Worker secret. Production uses `SITE_URL` as `BETTER_AUTH_URL`.

Sign-in requires a privately provisioned account whose email is both approved and enabled in `ADMIN_EMAILS`. There is no public registration. During setup, D1 stores a browser fingerprint and an expiry time. Before opening any admin page or using admin APIs, the administrator must replace this approval with a personal password. D1 then stores only its Better Auth hash.

For local sign-in, set `ADMIN_EMAILS` in an ignored `.env` and run `pnpm infra:dev` for the local Worker with D1. Seed a matching test account separately in local D1 before visiting `http://localhost:8787/admin/login`. The GitHub Actions provisioning workflow only updates production D1. Plain `pnpm dev` is suitable for public pages and lacks the Worker bindings.

### First sign-in or password reset

Deploy the updated login page and Worker to production first. Set `ADMIN_EMAILS` to both [approved addresses](src/server/approved-admins.ts) in the exact order shown. Use one [Provision admin accounts](.github/workflows/provision-admins.yml) run per person. No password secrets or email delivery are needed.

1. The administrator opens `/admin/login` on the production domain, enters their approved email address in both fields and submits the form. Keep this tab open. The browser generates a private random value and displays its public fingerprint.
2. The operator confirms the person's identity and browser code directly with them. On GitHub, select **Actions → Provision admin accounts → Run workflow** on `main`. Choose account `1` or `2` in the configured order and paste only the public browser code. Check **Reset** only when replacing an established password. Approval revokes sessions for the selected account.
3. Within 15 minutes of approval, the administrator continues in the same tab, chooses a unique password of 20–128 characters and signs in again with that password. The email address alone cannot open a session. The private browser value and the chosen password stay out of GitHub.
4. If the tab is closed, reloaded or the approval expires, repeat the process with a fresh code. A new approval replaces any pending one for this account.

### Production verification and rollback

- Record the current Worker version before deployment. Verify the deployment and D1 migration completed and privately provision the approved accounts before testing.
- In a browser without a Better Auth session, confirm `/admin` redirects to sign-in and `/api/auth/me` returns 401. Confirm each provisioned administrator must change their password before accessing admin data, can sign back in with the new password, reload the dashboard, open journeys, media and inquiries, then sign out. Verify the session is rejected after logout. Check that an unlisted account is denied.
- Verify public pages and monitor Worker errors. To roll back, restore a previous Worker version that supports Better Auth with its existing bindings. Keep the additive D1 tables in place and preserve Alchemy state.

## Contributor & Agent Guidelines

See [AGENTS.md](./AGENTS.md) for architecture conventions, accessibility/SEO requirements, and workflow governance. Claude Code users automatically inherit these rules via [CLAUDE.md](./CLAUDE.md).
