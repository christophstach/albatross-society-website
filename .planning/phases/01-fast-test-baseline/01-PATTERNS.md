# Phase 1: Fast Test Baseline - Pattern Map

**Mapped:** 2026-12-25
**Scope:** test files, test config, scripts, docs. No application code.

All paths are relative to `apps/web/src/` unless stated. Line numbers refer to the current tree, before any edit (renames with `git mv` do not shift them). Move maps, the three-project config and the setup file are in `01-RESEARCH.md` and are not repeated here.

## File Classification

| New/Modified File                                                 | Role          | Data Flow                    | Closest Analog                                   | Match                    |
| ----------------------------------------------------------------- | ------------- | ---------------------------- | ------------------------------------------------ | ------------------------ |
| `apps/web/vitest.config.ts`                                       | config        | batch                        | itself; RESEARCH Pattern 1                       | exact                    |
| `dom-test-setup.ts` (new)                                         | test utility  | event-driven                 | `pages/HomePage.test.tsx:37-47`                  | role-match               |
| `head-test-utils.ts` (new, optional)                              | test utility  | transform                    | `dialog-test-utils.ts`                           | role-match               |
| `components/admin/admin-test-fixtures.ts` (new)                   | test fixture  | transform                    | `components/admin/admin.test.tsx:22-59, 771-809` | exact (source)           |
| 6 mixed files split in two                                        | test          | transform / request-response | the source file itself                           | exact                    |
| 20 targets from `HomePage.test.tsx`                               | test          | request-response             | the source blocks                                | exact                    |
| 7 targets from `admin.test.tsx`                                   | test          | request-response             | the source blocks                                | exact                    |
| `apps/web/package.json`, `package.json`, `AGENTS.md`, `README.md` | config / docs | -                            | existing `test` rows                             | exact                    |
| Phase reporter, parity script (temporary)                         | utility       | batch                        | none                                             | RESEARCH "Code Examples" |

## File-Style Conventions

- Double quotes, semicolons, 2-space indent, trailing commas, about 100 columns (oxfmt; run `pnpm format`).
- Imports: helpers, then `@solidjs/testing-library`, `solid-js`, `vitest`, then relative modules. `import type` or inline `type` (`verbatimModuleSyntax`).
- No `@/` alias in the tests read here; imports are relative. Server tests write the `.ts` extension, component tests omit it.
- Render with `render(() => (<I18nProvider locale="en">...</I18nProvider>))`. Some tests deliberately omit the provider (see below); do not add it.
- Lint suppression form (`server/auth.test.ts:191`): `// oxlint-disable-next-line <rule>`, plus `-- <reason>`.
- Test names and outer `describe` titles stay unchanged.

## Pattern Assignments

### Shared utility files

**`head-test-utils.ts`**: follow the `dialog-test-utils.ts` shape (one comment, named export, no `.test.` in the name):

```ts
// jsdom exposes HTMLDialogElement but doesn't implement the modal methods.
export function stubDialog(dialog: HTMLDialogElement) {
```

Move `readHeadAlternates` (`HomePage.test.tsx:49-56`). It is used by the HomePage, JourneyDetailPage and NotFoundPage targets. `readOgAlternateLocales` (58-62) is used only by HomePage and stays there.

**`dom-test-setup.ts`**: replaces these blocks:

- `HomePage.test.tsx:37-47` (cleanup, flush, both store resets, `restoreAllMocks`, `lang`, `dir`, history)
- `admin.test.tsx:61-66`
- `i18n/i18n.test.tsx:44-49`

**`admin-test-fixtures.ts`** (in `components/admin/`): add `export` to the following.

| Symbol                             | Lines in `admin.test.tsx` |
| ---------------------------------- | ------------------------- |
| `SAMPLE_USER`                      | 22-27                     |
| `SAMPLE_JOURNEY`                   | 29-35                     |
| `SAMPLE_INQUIRIES`                 | 37-52                     |
| `jsonResponse`                     | 54-59                     |
| `SAMPLE_ASSET_1`, `SAMPLE_ASSET_2` | 771-787                   |
| `SAMPLE_SITE_SLOTS`                | 789-809                   |

Its imports: `ACROSS_IBERIA_JOURNEY` from `../../content/journeys/across-iberia`; types `AdminInquiryDto`, `AdminJourneyDto`, `AdminMediaAssetDto`, `AdminSiteMediaSlotDto`, `AdminUserDto` from `./types` (as at lines 4, 15-21).

### `admin.test.tsx` targets (all `.integration.test.tsx`)

Every target also imports `describe, expect, it` from `vitest`. Source imports are at lines 1-21.

| Target                              | Block lines | testing-library / solid / vitest extras                   | Modules and types                                                          | Fixtures                                 |
| ----------------------------------- | ----------- | --------------------------------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------- |
| `components/admin/AdminShell`       | 68-170      | `fireEvent, render, waitFor`; `vi`                        | `./AdminShell`                                                             | `SAMPLE_USER`, `jsonResponse`            |
| `components/admin/JourneyEditor`    | 172-413     | `fireEvent, render, waitFor`; `flush`; `vi`               | `./JourneyEditor`, `getMapPresetById` (`./mapPresets`), `MediaImage`       | `SAMPLE_JOURNEY`, `jsonResponse`         |
| `components/admin/InquiryList`      | 415-576     | `fireEvent, render, waitFor`; `flush`; `vi`               | `./InquiryList`, `AdminInquiryDto`                                         | `SAMPLE_INQUIRIES`, `jsonResponse`       |
| `pages/admin/AdminDashboardPage`    | 578-649     | `fireEvent, render, waitFor`; `vi`                        | `./AdminDashboardPage`, `AdminJourneyDto` (`../../components/admin/types`) | user, journey, inquiries, `jsonResponse` |
| `components/admin/RouteMapBuilder`  | 651-769     | `fireEvent, render`; `createSignal, flush`                | `./RouteMapBuilder`, `ACROSS_IBERIA_JOURNEY`                               | none                                     |
| `components/admin/ImageUploadField` | 811-880     | `fireEvent, render, waitFor`; `createSignal, flush`; `vi` | `./ImageUploadField`, `MediaImage`                                         | both assets, `jsonResponse`              |
| `components/admin/MediaManager`     | 882-983     | `fireEvent, render, waitFor`; `flush`; `vi`               | `./MediaManager`                                                           | both assets, slots, `jsonResponse`       |

### `HomePage.test.tsx` targets

Source imports are at lines 1-35. Adjust relative depth per target. `cleanup` is only needed where a test calls it mid-body (InquiryForm, siteMediaStore, JourneyCard); keep those calls.

| Target                             | Source lines              | testing-library / solid / vitest extras              | Modules                                                                                                                                                  |
| ---------------------------------- | ------------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pages/HomePage`                   | 58-62, 64-190             | `render, waitFor`; `vi`                              | `I18nProvider, Locale`, `HomePage`, `readHeadAlternates`                                                                                                 |
| `components/IberiaRouteMap`        | 192-231                   | `fireEvent, render`; `flush`                         | `IberiaRouteMap`, `I18nProvider`                                                                                                                         |
| `components/InquiryForm`           | 233-415                   | `cleanup, fireEvent, render, waitFor`; `flush`; `vi` | `InquiryForm`, `ACROSS_IBERIA_JOURNEY`, `I18nProvider`                                                                                                   |
| `components/FaqAccordion`          | 417-449                   | `fireEvent, render`; `flush`                         | `FaqAccordion`, `I18nProvider`                                                                                                                           |
| `components/SiteHeader`            | 451-488                   | `fireEvent, render`; `flush`                         | `SiteHeader`, `I18nProvider`, `stubDialog` (`../dialog-test-utils`)                                                                                      |
| `pages/journeys/JourneysPage`      | 490-504, 526-544, 555-591 | `render, waitFor`; `Component`; `vi`                 | `JourneysPage`, `HomePage`, `I18nProvider`                                                                                                               |
| `pages/ExperiencesPage`            | 490-497, 505-511, 526-544 | `render, waitFor`; `Component`                       | `ExperiencesPage`, `I18nProvider`                                                                                                                        |
| `pages/AboutPage`                  | same wrapper, row 512-518 | same                                                 | `AboutPage`, `I18nProvider`                                                                                                                              |
| `pages/InquirePage`                | same wrapper, row 519-525 | same                                                 | `InquirePage`, `I18nProvider`                                                                                                                            |
| `components/JourneyDetail`         | 546-553                   | `render`                                             | `JourneyDetail`, `ACROSS_IBERIA_JOURNEY` (no provider)                                                                                                   |
| `router`                           | 593-620                   | none                                                 | `createAppRouter` (`./router`)                                                                                                                           |
| `pages/PrivacyPage`                | 623-668                   | `render, waitFor`                                    | `PrivacyPage`, `I18nProvider, Locale`                                                                                                                    |
| `lib/journeysStore`                | 670-709                   | `render, waitFor`; `vi`                              | `useJourneys, usePublishedJourneys, resetJourneysCacheForTests` (called at 683), `ACROSS_IBERIA_JOURNEY`                                                 |
| `pages/journeys/JourneyDetailPage` | 711-827                   | `render, waitFor`                                    | `JourneyDetailPage`, `I18nProvider, Locale`, `readHeadAlternates`                                                                                        |
| `pages/NotFoundPage`               | 829-868                   | `render, waitFor`                                    | `NotFoundPage`, `I18nProvider, Locale`, `readHeadAlternates`                                                                                             |
| `server/api/sitemap` (`.ts`)       | 870-918                   | none                                                 | `GET as getSitemap` from `./sitemap.ts`                                                                                                                  |
| `pages/admin/AdminLoginPage`       | 920-1011                  | `fireEvent, render, waitFor`; `vi`, `afterEach`      | `AdminLoginPage`, `I18nProvider`                                                                                                                         |
| `lib/siteMediaStore`               | 1013-1162                 | `cleanup, render, waitFor`; `flush`; `vi`            | `useSiteMedia, useSiteMediaSlot, resolveMediaAlt`, `DEFAULT_SITE_MEDIA` (`../content/media`), `HomePage`, `ExperiencesPage`, `AboutPage`, `I18nProvider` |
| `components/RouteMap`              | 1164-1204                 | `fireEvent, render`; `flush`                         | `RouteMap`, `ACROSS_IBERIA_JOURNEY, type Journey`, `I18nProvider`                                                                                        |
| `components/JourneyCard`           | 1206-1285                 | `cleanup, render, waitFor`; `flush`; `vi`            | `JourneyCard`, `JourneyDetailPage`, `ACROSS_IBERIA_JOURNEY, Journey`, `DEFAULT_SITE_MEDIA`, `I18nProvider`                                               |

Notes:

- The `describe` wrappers to repeat are `"Dedicated subpages and localized re-exports"` (490, closes 621) for every target taken from lines 491-620, and `"siteMediaStore and dynamic public media"` (1027, closes 1286) for `lib/siteMediaStore`, `RouteMap` and `JourneyCard`.
- Consumers: `DualConsumer` 670-679; `DualMediaConsumer` 1013-1025.
- Cleanup that must survive: `vi.unstubAllEnvs()` in `finally` (79-81); AdminLoginPage `afterEach` (921-924).
- The `oxc/no-map-spread` comment goes above the `.map` at line 1167.
- Line 339-364 is the InquiryForm trim candidate (second half 353-363). Trim only in the later commit.

### The six mixed files

Delete the line-1 `// @vitest-environment node` docblocks (not present in `preview.test.ts` or `i18n.test.tsx`).

**`server/journeys`** (imports 3-20; wrapper `describe` 120)

| Half        | Blocks  | Helpers                                                                  | Imports                                                                                                                                                          |
| ----------- | ------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| unit        | 121-362 | `buildValidJourneyInput` 22-28                                           | `describe, expect, it`; `ACROSS_IBERIA_JOURNEY, JOURNEYS`; `getPublicJourneyBySlug, listPublicJourneys, listPublishedJourneySlugsFromDb, validateJourneyInput`   |
| integration | 364-442 | 22-28 (duplicate), `buildJourneyRow` 30-60, `createMockJourneyDb` 62-118 | `describe, expect, it, vi`; `APIEvent`, `AppDb`, `JourneyRow`, `GET`, `ACROSS_IBERIA_JOURNEY`, repository functions, `validateJourneyInput`, `type JourneyInput` |

**`server/inquiries`** (imports 3-16; wrapper 86)

| Half        | Blocks  | Helpers                                              | Imports                                                                                                                     |
| ----------- | ------- | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| unit        | 87-217  | none                                                 | `describe, expect, it`; the two `validate*` functions                                                                       |
| integration | 219-390 | `buildInquiryRow` 18-35, `createMockInquiryDb` 37-84 | `vi`, `D1Database`, `APIEvent`, `AppDb`, `InquiryRow`, `POST`, `createInquiry, deleteInquiry, listInquiries, updateInquiry` |

**`server/media`** (imports 3-17; wrapper 96; `beforeEach` 97-99 in both)

| Half        | Blocks                                                                    | Helpers                    | Imports                                                                                                                                                                                                   |
| ----------- | ------------------------------------------------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| unit        | 101-179, 247-299 (inside a repeated `GET /api/media/[key]` describe, 208) | none                       | `beforeEach, describe, expect, it`; `MAX_MEDIA_FILE_SIZE, buildTransformedEtag, deleteMedia, getMediaObject, isValidMediaKey, listMedia, parseImageTransformParams, resetInMemoryMediaStore, uploadMedia` |
| integration | 181-206, 208-245, 301-407                                                 | `createMockR2Bucket` 19-94 | plus `vi`; `ImagesBinding, R2Bucket, R2Object, R2ObjectBody`, `APIEvent`, `getMediaRoute`, `deleteMedia, getMediaObject, listMedia, uploadMedia, resetInMemoryMediaStore`                                 |

Keep the `vi.unstubAllGlobals()` `finally` (around 323).

**`server/siteMedia`** (imports 3-21; wrapper 51; `beforeEach` 52-54 in both; `in-memory fallback and DB operations` 125 repeated in both)

| Half        | Blocks           | Helpers                       | Imports                                                                                                                                                                                                   |
| ----------- | ---------------- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| unit        | 56-123, 126-149  | none                          | `DEFAULT_SITE_MEDIA, SITE_MEDIA_SLOTS, isSafeImageUrl, isSiteMediaSlotId`; `getSiteMediaMap, listSiteMedia, resetInMemorySiteMediaStore, resetSiteMediaSlot, upsertSiteMediaSlot, validateSiteMediaInput` |
| integration | 150-180, 183-194 | `createMockSiteMediaDb` 23-49 | `vi`, `APIEvent`, `AppDb`, `SiteMediaRow`, `DEFAULT_SITE_MEDIA`, `getPublicSiteMedia`, `listSiteMedia, resetSiteMediaSlot, upsertSiteMediaSlot, resetInMemorySiteMediaStore`                              |

**`server/preview`** (imports 1-3; constants 5-8; wrapper 9)

| Half        | Blocks | Constants                  | Imports                                   |
| ----------- | ------ | -------------------------- | ----------------------------------------- |
| unit        | 10-17  | `path`, `base`, `fallback` | `describe, it, expect`; `previewImage`    |
| integration | 18-49  | all four                   | plus `vi`; `previewImage`, `servePreview` |

**`i18n/i18n`** (imports 1-27)

| Half        | File                        | Blocks                          | Imports                                                                                                                                                        |
| ----------- | --------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| unit        | `i18n.test.ts`              | `collectLeafKeys` 29-42, 51-308 | `describe, expect, it`; from `./index` everything at lines 5-26 except `I18nProvider` and `useI18n`, including `type TranslationKey`; `type Locale` not needed |
| integration | `i18n.integration.test.tsx` | consumers 310-342, 344-430      | `render, waitFor`; `createSignal, flush`; `describe, expect, it`; `DEFAULT_LOCALE, I18nProvider, formatCurrency, formatNumber, useI18n, type Locale`           |

Lines 44-49 (`afterEach`) are dropped; the unit half must not touch `document`.

## Shared Patterns

### Fetch mocking (keep as is in moved tests)

**Source:** `pages/HomePage.test.tsx:235-241`. **Applies to:** component and store targets.

```ts
const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (url.includes("/api/inquiries")) {
    return Response.json({ ok: true, id: "inq-test-1" }, { status: 201 });
  }
  return Response.json({ journeys: [ACROSS_IBERIA_JOURNEY] }, { status: 200 });
});
```

### Current config to replace

**Source:** `apps/web/vitest.config.ts`. Keep `plugins: [solid()]` and both `resolve.alias` entries; replace the `test` block (`environment: "jsdom"`, `passWithNoTests`, one `include`) with RESEARCH Pattern 1.

### Scripts

`apps/web/package.json` has `"test": "vitest run"` as the last script; the root delegates with `pnpm --filter @albatross/web test`. Add `test:unit` and `test:integration` the same way.

### Files needing only a rename

`server/auth`, `server/api/routes/admin/admin-api`, `middleware`, `db/across-iberia-migration`, `db/google-migration`, `App.hydration`, `pages/a11y`. Their generic `afterEach` may be removed per RESEARCH; `pages/a11y.test.tsx:17-20` is only `cleanup(); flush();`. `App.hydration` keeps its router and `_$HY` cleanup.

## No Analog Found

| File                  | Reason                                            |
| --------------------- | ------------------------------------------------- |
| Vitest phase reporter | No custom reporter in the repo; use RESEARCH code |
| Name-parity script    | No such script; use RESEARCH code                 |

## Metadata

**Read:** `HomePage.test.tsx`, `dialog-test-utils.ts`, `vitest.config.ts` in full; `admin.test.tsx`, the mixed files, `a11y` and `App.hydration` by targeted extraction. Per-block import lists were derived by identifier search, so `pnpm typecheck` and `pnpm lint` are the check after each move.
