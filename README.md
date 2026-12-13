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

[`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) runs `pnpm check` and `pnpm build` on pull requests targeting `main`, pushes to `main`, and manual runs. After both checks pass, pushes and manual runs on `main` deploy the `prod` stage to Cloudflare via Alchemy unless deployments are paused.

Configure the repository under **Settings → Secrets and variables → Actions**.

### Secrets

- `CLOUDFLARE_API_TOKEN` — Scope the token to the target account. Grant Workers Scripts, D1 and R2 edit permissions, plus Account Settings and Secrets Store permissions for Alchemy's remote `Cloudflare.state()` store. When binding a custom domain, also grant permission to read the target zone and manage the Worker domain there.
- `CLOUDFLARE_ACCOUNT_ID` — The target account's 32-character hexadecimal ID.

### Variables

- `SITE_URL` — Set to `https://albatross-society.com`. Both the build and deployment steps use `vars.SITE_URL` for `SITE_URL` and `VITE_SITE_URL`.
- `CUSTOM_DOMAIN` — Set to `albatross-society.com` once the zone is active in the target account. Leave empty to deploy without binding the domain.
- `CF_ACCESS_TEAM_DOMAIN` — The target Zero Trust team domain, such as `your-team.cloudflareaccess.com`.
- `CF_ACCESS_AUD` — The audience tag of the target Cloudflare Access application protecting admin access.
- `DEPLOY_PAUSED` — Set to `true` during migration to skip automatic and manual deployment jobs while checks and builds continue.

Once the target account, data, DNS and Access settings are verified, set `DEPLOY_PAUSED` to `false`. Start a new run from **Actions → CI & Deploy → Run workflow** and select `main` to deploy the current revision.

## Contributor & Agent Guidelines

See [AGENTS.md](./AGENTS.md) for architecture conventions, accessibility/SEO requirements, and workflow governance. Claude Code users automatically inherit these rules via [CLAUDE.md](./CLAUDE.md).
