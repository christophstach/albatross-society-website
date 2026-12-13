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

[CI & Deploy](./.github/workflows/deploy.yml) runs `pnpm check` and a production build on pull requests targeting `main`, pushes to `main` and manual runs. Pull requests only run checks. Unpaused pushes to `main` deploy staging. Production always requires a manual run on `main`.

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
- `DEPLOY_PAUSED` — Set to `true` to pause deployments while checks continue. To deploy once, select **Actions → CI & Deploy → Run workflow**, choose `main`, select the stage and check `deploy_while_paused`. The pause remains in effect.

### Production stage migration

1. Select `production` and check `inspect_only` to review ownership without deploying, even while paused. Inspect the existing Worker version and domain before cutover. Deploy and verify staging separately.
2. Run `production` with `inspect_only` unchecked. The workflow serializes with admin provisioning, migrates or validates the existing `prod` state and renames the Worker in place. It keeps the original database, media and authentication secret. The Alchemy plan gate rejects creation in production and rejects replacement, deletion and adoption in either environment. It applies the inspected plan under the same state lease.
3. Check the production state and binding verification step, then verify the public site and admin routes at the custom domain. A successful deployment alone does not establish DNS readiness.

If a check fails, keep deployments paused and inspect ownership again. Keep the legacy state for recovery. Never deploy or destroy `prod` after cutover, use `--adopt` to bypass a conflict, or reset accounts to troubleshoot migration. For a code rollback, restore the previous Worker version on the renamed Worker with its existing bindings.

## Administrator authentication

Better Auth stores users, accounts, sessions and verification data in the existing D1 database. Alchemy applies SQL migrations from `drizzle/`, generates a random `BETTER_AUTH_SECRET` once per stage and preserves it in state. Keep that state private and persistent. Alchemy binds the generated value as a Worker secret. Production uses `SITE_URL` as `BETTER_AUTH_URL`.

Sign-in requires a privately provisioned account whose email is both approved and enabled in `ADMIN_EMAILS`. There is no public registration. D1 stores only Better Auth password hashes. Each new or reset account must change its temporary password before opening any admin page or using admin APIs.

For local sign-in, set `ADMIN_EMAILS` in an ignored `.env` and run `pnpm infra:dev` for the local Worker with D1. Seed a matching test account separately in local D1 before visiting `http://localhost:8787/admin/login`. The GitHub Actions provisioning workflow only updates production D1. Plain `pnpm dev` is suitable for public pages and lacks the Worker bindings.

### Provision or reset an admin password

After deployment and D1 migration, use the [private provisioning workflow](.github/workflows/provision-admins.yml) on `main`. It runs [the provisioning script](scripts/provision-admins.mjs) with the existing Cloudflare credentials.

1. For provisioning, set `ADMIN_EMAILS` to both [approved addresses](src/server/approved-admins.ts) in the exact order shown. Use a password manager to generate a distinct temporary password for each selected account. Each password must contain 20–128 characters with no carriage returns or line feeds (CR/LF).
2. Set temporary GitHub Actions **secrets** `ADMIN_PASSWORD_1` and/or `ADMIN_PASSWORD_2` for the first and second addresses respectively. Never enter a password in workflow inputs.
3. Run the workflow manually on `main`. Select `both` for initial setup, or `1` or `2` for a single account. Confirm successful completion and delete the temporary password secrets. Share each temporary password only with its intended recipient through a private channel. The workflow revokes all sessions for each selected account and leaves other accounts untouched.

### First sign-in after setup or reset

1. Visit `/admin/login` and sign in with your approved email and temporary password.
2. Enter the temporary password again and choose a different, unique password of 20–128 characters. Confirm your new password and save it in your password manager.
3. Sign in again with your new password to enter the workspace. The change invalidates your previous sessions and temporary password. Your new password stays out of GitHub Actions.

### Production cutover and rollback

- Record the current Worker version and existing external access settings. Keep the existing gate active during deployment. Verify the deployment and D1 migration completed and privately provision the approved accounts before testing.
- Pass the existing gate first. In a browser without a Better Auth session, confirm `/admin` redirects to sign-in and `/api/auth/me` returns 401. Confirm each provisioned administrator must change their password before accessing admin data, can sign back in with the new password, reload the dashboard, open journeys, media and inquiries, then sign out. Verify the session is rejected after logout. Check that an unlisted account is denied.
- Only after these checks pass, disable the external gate for this application. Repeat the checks in a fresh browser session, including unauthenticated API requests, and verify public pages. Monitor Worker errors.
- If verification fails, keep or restore the external gate before rolling back to the recorded Worker version with its previous bindings. Keep the additive D1 tables in place and preserve Alchemy state. Retire obsolete gate settings only after successful verification.

## Contributor & Agent Guidelines

See [AGENTS.md](./AGENTS.md) for architecture conventions, accessibility/SEO requirements, and workflow governance. Claude Code users automatically inherit these rules via [CLAUDE.md](./CLAUDE.md).
