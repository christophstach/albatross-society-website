# Architecture Research

**Researched:** 2026-12-25

## Target

```text
Browser -> apps/web Worker (SSR, assets, robots, CSP)
             |  service binding API (forwards /api/* and does SSR lookups)
             v
           apps/api Worker (workersDev: false, no domain)
             DB, MEDIA, IMAGES, INQUIRY_EMAIL, rate limits, auth and OAuth secrets
packages/contracts: HttpApi definition, schemas, tagged failures (browser-safe)
```

## Where bindings are used outside `/api/*` today

These must move or be forwarded before `apps/web` can lose its bindings:

| Consumer                             | Uses               | Target                                                                  |
| ------------------------------------ | ------------------ | ----------------------------------------------------------------------- |
| `middleware.ts` `loadJourneys`       | D1                 | API call over the binding, falling back to static `JOURNEYS` on failure |
| `server/auth.ts` `protectAdminPages` | D1, auth secrets   | Session lookup over the binding                                         |
| `server/preview.ts` `servePreview`   | R2, Images, assets | Transform in the API; static fallback card stays in `apps/web`          |
| `server/api/sitemap.ts`              | D1                 | Journey list over the binding; rendering stays in `apps/web`            |

## Shared code to relocate

Server and database modules import from `apps/web/src/content`, `i18n` and `lib` (journey types, media slots, inquiry options, locales, the English dictionary, inquiry links). `infra/alchemy.run.ts` imports `approved-admins.ts` and `deployment.ts` from `apps/web/src/server`. Domain types and validation go to `packages/contracts`; deployment resolution goes to `infra`.

## Auth across the binding

`authContext` compares `new URL(request.url).origin` with `BETTER_AUTH_URL` and checks `Origin`. Forward the original request unchanged so URL, cookies, `Origin`, `cf-connecting-ip` and `Set-Cookie` survive. Keep the `BetterAuthSecret` and `Database` / `MediaBucket` logical IDs unchanged in Alchemy: a renamed ID means a new secret or a replaced resource.

## Build order

Contracts first, then the API Worker beside the existing handlers, then switch the forwarder, then remove the old handlers and bindings. Each step leaves `main` working, because every push to `main` deploys to staging.
