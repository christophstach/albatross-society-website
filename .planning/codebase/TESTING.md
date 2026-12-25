---
last_mapped_commit: 3e184255e66a3c0244c05a3b32eff8fcef37b080
last_mapped_at: 2026-12-25
---

# Testing Patterns

**Analysis Date:** 2026-12-25

## Test Framework

**Runner:**

- Vitest `^5.1.2` (`apps/web/package.json`)
- Config: `apps/web/vitest.config.ts`
  - Uses `@solidjs/vite-plugin` (`solid()`) to compile SolidJS 2 JSX.
  - Default test environment: `jsdom` (`jsdom@^31.3.0`); server/DB/middleware suites opt into Node via top-of-file `// @vitest-environment node`.
  - Aliases `@` to `apps/web/src` and `cloudflare:workers` to `apps/web/src/server/cloudflare-workers.mock.ts`.
  - Discovers `src/**/*.{test,spec}.{ts,tsx}` with `passWithNoTests: true`.

**Assertion Library:**

- Vitest built-in `expect` and `expectTypeOf` (`import { describe, expect, expectTypeOf, it, vi } from "vitest"`).
- UI DOM rendering and interaction via `@solidjs/testing-library` (`1.0.0-rc.2`: `render`, `cleanup`, `fireEvent`, `waitFor`) paired with `flush` from `solid-js`.
- Automated WCAG 2.2 accessibility assertions via `axe-core` (`^4.14.1`).
- Note: `@testing-library/jest-dom` is listed in `apps/web/package.json` devDependencies, but test suites do not import it — use standard Vitest matchers (`toBeTruthy()`, `toBeNull()`, `getAttribute(...)`, `textContent`) rather than `toBeInTheDocument()`.

**Run Commands:**

```bash
pnpm test                                           # Run all Vitest tests once (vitest run in @albatross/web)
pnpm --filter @albatross/web exec vitest            # Watch mode during development
pnpm --filter @albatross/web exec vitest run src/server/auth.test.ts  # Run a single test file
pnpm check                                          # Full quality gate: format, lint, design lint, typecheck, test, build
```

## Test File Organization

**Location:**

- Co-locate every test file directly beside the module or feature directory it tests inside `apps/web/src/` (no separate `tests/` directory).
- Shared test helpers live alongside their consumers:
  - `apps/web/src/dialog-test-utils.ts` — polyfills `HTMLDialogElement.prototype.showModal`/`close` in jsdom.
  - `apps/web/src/server/cloudflare-workers.mock.ts` — empty `env` module mapped to `cloudflare:workers` by `apps/web/vitest.config.ts`.

**Naming:**

- Use `*.test.ts` for pure logic, server, DB migration, and API route tests.
- Use `*.test.tsx` for SolidJS component, page, hydration, i18n provider, and `axe-core` tests.

**Structure:**

```text
apps/web/src/
├── App.hydration.test.tsx                        # SSR vs client Solid hydration ID parity & drawer mount
├── dialog-test-utils.ts                          # jsdom HTMLDialogElement stub helper
├── middleware.test.ts                            # CSP nonce, security headers, robots.txt (node env)
├── components/admin/
│   ├── admin.test.tsx                            # AdminShell, JourneyEditor, MediaManager, InquiryList, RouteMapBuilder
│   └── routeGeometry.test.ts                     # SVG route geometry math
├── content/journeys/
│   └── journeys.test.ts                          # Static journey catalog invariants (node env)
├── db/
│   ├── across-iberia-migration.test.ts           # SQLite migration verification via node:sqlite (node env)
│   └── google-migration.test.ts                  # Better Auth Google migration via node:sqlite (node env)
├── i18n/
│   └── i18n.test.tsx                             # Locale parsing, Accept-Language, dictionary parity, I18nProvider
├── lib/
│   └── seo.test.ts                               # Canonical URLs, hreflang, OG preview images, JSON-LD
├── pages/
│   ├── HomePage.test.tsx                         # Public pages, forms, accordion, header, stores, localized routes
│   └── a11y.test.tsx                             # axe-core WCAG sweeps across all public pages & landmarks
└── server/
    ├── cloudflare-workers.mock.ts                # Vitest alias target for cloudflare:workers
    ├── auth.test.ts                              # Full Better Auth + SQLite D1 adapter OAuth flow (node env)
    ├── deployment.test.ts                        # Stage/domain/worker naming rules
    ├── env.test.ts                               # Effect Config/Layer bindings + expectTypeOf<WebsiteEnv> (node env)
    ├── inquiries.test.ts                         # Schema validation, DB CRUD, POST /api/inquiries & email (node env)
    ├── journeys.test.ts                          # Journey validation, DB CRUD, GET /api/journeys (node env)
    ├── media.test.ts                             # R2 bucket, key validation, Cloudflare Images transforms (node env)
    ├── preview.test.ts                           # Dynamic OG cover image transform & fallback middleware
    ├── siteMedia.test.ts                         # Site media slot upsert/reset (node env)
    └── api/routes/admin/
        └── admin-api.test.ts                     # All /api/admin/* route handlers & auth guards (node env)
```

## Test Structure

**Suite Organization (UI Component / Page Test — `apps/web/src/pages/HomePage.test.tsx`):**

```tsx
import { cleanup, fireEvent, render, waitFor } from "@solidjs/testing-library";
import { flush } from "solid-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider, type Locale } from "../i18n";
import { resetJourneysCacheForTests } from "../lib/journeysStore";
import { resetSiteMediaStoreForTests } from "../lib/siteMediaStore";
import HomePage from "./HomePage";

afterEach(() => {
  cleanup();
  flush();
  resetJourneysCacheForTests();
  resetSiteMediaStoreForTests();
  vi.restoreAllMocks();
  document.documentElement.lang = "";
  document.documentElement.dir = "";
  window.history.replaceState(null, "", "/");
});

describe("HomePage", () => {
  it.each<{ locale: Locale; heading: string; title: string }>([
    { locale: "en", heading: "Private Golf & Cultural Journeys", title: "..." },
    { locale: "zh-Hans", heading: "私人高尔夫与人文之旅。", title: "..." },
    { locale: "zh-Hant", heading: "私人高爾夫與人文之旅。", title: "..." },
  ])("renders localized editorial sections for $locale", async ({ locale, heading, title }) => {
    const { getAllByRole, getByRole } = render(() => (
      <I18nProvider locale={locale}>
        <HomePage />
      </I18nProvider>
    ));

    expect(getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(getByRole("heading", { level: 1, name: heading })).toBeTruthy();

    await waitFor(() => {
      expect(document.title).toBe(title);
    });
  });
});
```

**Suite Organization (Server / Node Test — `apps/web/src/middleware.test.ts`):**

```ts
// @vitest-environment node

import type { StartRequestEvent } from "@solidjs/vite-plugin";
import { describe, expect, it } from "vitest";
import middlewares from "./middleware.ts";

describe("security and non-production indexing middleware", () => {
  it("applies strict per-request nonce CSP and security headers on HTML responses", async () => {
    const event = createStartEvent("https://albatross-society.com/", {
      ALCHEMY_STAGE: "production",
      VITE_DEPLOY_STAGE: "production",
    });

    const response = await middlewares[0]!(event, async () => {
      return new Response("<!doctype html><html></html>", {
        status: 200,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    });

    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });
});
```

**Patterns:**

- **SolidJS 2 reactivity flushing:** Always call `flush()` from `solid-js` immediately after `fireEvent.*`, signal updates (`setActiveLocale(...)`), or `cleanup()` so synchronous SolidJS 2 reactive graphs settle before assertions.
- **Explicit cleanup:** Reset DOM, stores, spies, `document.documentElement.lang`/`dir`, and `window.history` in `afterEach`.
- **Parameterized matrix tests:** Use `it.each(...)` extensively for multi-locale checks (`en`, `zh-Hans`, `zh-Hant`), deployment stages (`staging`, `preview`, `dev`, `*.workers.dev`), HTTP status codes, and error scenarios.
- **Role-based DOM queries:** Prefer accessible queries (`getByRole`, `getByLabelText`, `getAllByRole`) over CSS selectors; reserve `container.querySelector` for structural/head tags (`link[rel="canonical"]`, `script[type="application/ld+json"]`, `dialog`).
- **jsdom `<dialog>` stubbing:** Call `stubDialog(drawer)` from `apps/web/src/dialog-test-utils.ts` before opening/closing `<dialog>` elements.

## Mocking

**Framework:** Vitest `vi` (`vi.fn`, `vi.spyOn`, `vi.mock`, `vi.importActual`, `vi.stubGlobal`, `vi.stubEnv`).

**Patterns:**

- **Browser `fetch` mocking in UI tests (`apps/web/src/pages/HomePage.test.tsx`, `apps/web/src/components/admin/admin.test.tsx`):**
  ```ts
  const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.includes("/api/inquiries")) {
      return Response.json({ ok: true, id: "inq-test-1" }, { status: 201 });
    }
    return Response.json({ journeys: [ACROSS_IBERIA_JOURNEY] }, { status: 200 });
  });
  ```
- **Partial module mocking in API route tests (`apps/web/src/server/api/routes/admin/admin-api.test.ts`):** Keep real validators/types with `vi.importActual` while stubbing repository I/O and `requireAdmin`:
  ```ts
  vi.mock("../../../journeys.ts", async () => {
    const actual =
      await vi.importActual<typeof import("../../../journeys.ts")>("../../../journeys.ts");
    return {
      ...actual,
      listAllJourneys: (...args: unknown[]) => mockListAllJourneys(...args),
      createJourney: (...args: unknown[]) => mockCreateJourney(...args),
    };
  });
  ```
- **In-memory SQLite D1 shim for auth & migrations (`apps/web/src/server/auth.test.ts`, `apps/web/src/db/google-migration.test.ts`):** Use Node's built-in `node:sqlite` (`DatabaseSync(":memory:")`) executing real Drizzle SQL files from `apps/web/drizzle/*.sql` wrapped in a minimal D1 `prepare().bind().raw()/all()/run()` adapter.
- **Chainable Drizzle mock for unit repository tests (`apps/web/src/server/inquiries.test.ts`, `apps/web/src/server/journeys.test.ts`):** Build a `createMockInquiryDb` / `createMockJourneyDb` returning chainable `{ from, where, orderBy, returning }` spies cast to `AppDb`.
- **In-memory R2 & Images binding fakes (`apps/web/src/server/media.test.ts`, `apps/web/src/server/preview.test.ts`):** Back a mock `R2Bucket` with a `Map<string, ...>` supporting `put`, `get`, `head`, `delete`, `list`, and inject mock Cloudflare bindings directly via `event.env` or `request.runtime.cloudflare.env`.
- **Environment variable stubbing (`apps/web/src/pages/HomePage.test.tsx`):** Wrap `vi.stubEnv("VITE_DEPLOY_STAGE", "staging")` in `try { ... } finally { vi.unstubAllEnvs(); }`.

**What to Mock:**

- External HTTP calls (`globalThis.fetch`, Google OAuth token exchange `https://oauth2.googleapis.com/token`).
- Cloudflare Worker bindings (`DB`, `MEDIA`, `IMAGES`, `INQUIRY_EMAIL`, `ASSETS`) injected via `event.env` rather than mutating globals.
- `HTMLDialogElement.showModal` / `close` in jsdom via `stubDialog`.

**What NOT to Mock:**

- Real `effect/Schema` validators — always exercise real validation schemas in route tests (preserved via `vi.importActual`).
- Real `I18nProvider`, dictionaries, and `Intl` formatters — wrap components in the real `<I18nProvider>`.
- Real Better Auth + Drizzle SQLite schema in `apps/web/src/server/auth.test.ts` — mock only Google's token endpoint while letting Better Auth handle cookies, OAuth state, rate limits, and DB hooks against `node:sqlite`.
- Real SQL migration files in `apps/web/src/db/*-migration.test.ts` — execute actual files from `apps/web/drizzle/`.

## Fixtures and Factories

**Test Data:**

- Reuse canonical domain constants from production content modules (`ACROSS_IBERIA_JOURNEY`, `JOURNEYS` from `apps/web/src/content/journeys/`, `DEFAULT_SITE_MEDIA` from `apps/web/src/content/media.ts`) so fixtures stay synchronized with schema changes.
- Define local factory helpers accepting `overrides: Partial<T> = {}` at the top of each test file:
  ```ts
  function buildInquiryRow(overrides: Partial<InquiryRow> = {}): InquiryRow {
    const now = new Date("2026-06-01T12:00:00.000Z");
    return {
      id: "inq-1",
      name: "Jane Golfer",
      email: "jane@example.com",
      journeySlug: "across-iberia",
      groupSize: "4 golfers",
      preferredSeason: "Autumn 2026",
      message: "Interested in the Iberian itinerary.",
      locale: "en",
      status: "new",
      adminNotes: "",
      createdAt: now,
      updatedAt: now,
      ...overrides,
    };
  }
  ```
- Define small response helpers like `jsonResponse(body, status = 200)` (`apps/web/src/components/admin/admin.test.tsx`) and `createStartEvent(url, env)` (`apps/web/src/middleware.test.ts`).

**Location:**

- Keep fixtures and builder factories local to each test file (no shared `fixtures/` directory).

## Coverage

**Requirements:** None enforced (no coverage threshold or coverage provider configured in `apps/web/vitest.config.ts` or `package.json`).

**View Coverage:**

```bash
pnpm --filter @albatross/web exec vitest run --coverage   # Requires installing @vitest/coverage-v8 first (not installed)
```

## Test Types

**Unit Tests:**

- Pure functions, Effect `Config`/`Layer`/`Schema` logic, i18n helpers, SEO builders, route geometry math, and static catalog invariants (`apps/web/src/server/env.test.ts`, `apps/web/src/lib/seo.test.ts`, `apps/web/src/components/admin/routeGeometry.test.ts`, `apps/web/src/server/deployment.test.ts`).
- Type-level assertions using Vitest `expectTypeOf` verify inferred Alchemy Cloudflare Worker env bindings (`WebsiteEnv` in `apps/web/src/server/env.test.ts`).

**Component & Integration Tests:**

- **UI & Hydration (`apps/web/src/pages/HomePage.test.tsx`, `apps/web/src/components/admin/admin.test.tsx`, `apps/web/src/App.hydration.test.tsx`):** Render real SolidJS 2 components in jsdom, verify interactive DOM flows, form validation, store fetch deduplication, `<SeoHead>` tags, and SSR/client `createUniqueId()` hydration parity.
- **Accessibility (`apps/web/src/pages/a11y.test.tsx`):** Run `axe.run(container, { rules: { "color-contrast": { enabled: false } } })` against every public page (`HomePage` in `en` and `zh-Hans`, `JourneysPage`, `JourneyDetailPage`, `ExperiencesPage`, `AboutPage`, `InquirePage`, `PrivacyPage`, `NotFoundPage`) plus landmark uniqueness across `SiteHeader` + `main` + `SiteFooter` (color contrast is validated separately by `pnpm lint:design`).
- **Database & Auth Integration (`apps/web/src/server/auth.test.ts`, `apps/web/src/db/google-migration.test.ts`, `apps/web/src/db/across-iberia-migration.test.ts`):** Run real Drizzle SQL migrations and Better Auth OAuth flows against in-memory `node:sqlite`.
- **API & Middleware (`apps/web/src/middleware.test.ts`, `apps/web/src/server/inquiries.test.ts`, `apps/web/src/server/api/routes/admin/admin-api.test.ts`, `apps/web/src/server/media.test.ts`):** Invoke `StartMiddleware` and `APIHandler` functions directly with Web Standard `Request`/`Response` objects.

**E2E Tests:**

- Not used (no Playwright or Cypress suite). Full-stack verification runs via `pnpm check` in CI (`.github/workflows/ci.yml`).

## Common Patterns

**Async Testing:**

- Use `waitFor(() => { ... })` from `@solidjs/testing-library` whenever assertions depend on `useHead`, async `fetch`, or Solid effects:
  ```tsx
  await waitFor(() => {
    expect(document.activeElement).toBe(
      getByRole("heading", { level: 3, name: "Thank You — Your Note Is In" }),
    );
  });
  ```
- For `waitUntil` background promises in Cloudflare Worker handlers (`apps/web/src/server/inquiries.test.ts`), attach a `vi.fn()` spy to `event.request` and await `waitUntil.mock.calls[0]![0]` before asserting side effects.
- Execute synchronous Effect programs with `Effect.runSync(...)` and layer injection via `Effect.provide(...)` (`apps/web/src/server/env.test.ts`).

**Error Testing:**

- Test rejected promises with `await expect(POST(event)).rejects.toThrow()` (`apps/web/src/server/inquiries.test.ts`).
- Test HTTP error contracts by asserting both status code and JSON body (and `Cache-Control: no-store` on admin routes):
  ```ts
  const response = (await POST(event)) as Response;
  expect(response.status).toBe(400);
  const body = (await response.json()) as { error: string };
  expect(body.error).toContain("email");
  ```
- Test UI form error states by asserting `role="alert"` count, `aria-invalid="true"`, and focus management back to the first invalid field (`expect(document.activeElement).toBe(name)` in `apps/web/src/pages/HomePage.test.tsx`).

---

_Testing analysis: 2026-12-25_
