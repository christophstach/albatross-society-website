# Project Research Summary

**Project:** Albatross Society — Default Stack Alignment
**Domain:** Architecture alignment of a live Cloudflare/SolidJS site
**Researched:** 2026-12-25
**Confidence:** HIGH

## Executive Summary

Nothing blocks the full alignment. Drizzle v1 RC works with the Better Auth adapter and Effect 4, and the installed Effect and Alchemy versions already contain every API the split needs.

The main risk is the Drizzle upgrade: a naive `drizzle-kit generate` produces a migration history that Alchemy refuses to deploy. A safe conversion was tested and must happen in one commit before any new migration.

The API split touches more than `/api/*`: SSR journey loading, admin page protection, social preview images and the sitemap also use bindings directly.

## Key Findings

### Recommended Stack

Pin `drizzle-orm` and `drizzle-kit` to `1.0.0-rc.6`. Keep Effect, Alchemy and Better Auth. See [STACK.md](./STACK.md).

### Expected Features

Everything the standard requires is in scope. TanStack Query and OTLP are optional. See [FEATURES.md](./FEATURES.md).

### Architecture Approach

A private `apps/api` Worker behind a service binding, with a browser-safe `HttpApi` definition in `packages/contracts`. See [ARCHITECTURE.md](./ARCHITECTURE.md).

### Critical Pitfalls

1. **Mixed migration layouts** fail deploys: convert all files byte-for-byte in one commit.
2. **Changed Alchemy IDs** replace the database, bucket or auth secret: keep them.
3. **Pushes to `main` deploy staging:** merge only complete steps.

## Implications for Roadmap

1. **Test baseline** first, so later refactors get fast feedback.
2. **Drizzle v1** in place, before files move.
3. **Contracts and API Worker**, then switch over and remove bindings from `apps/web`.
4. **Write protection, email reliability and observability** on the new API.
5. **Remaining strict lint and browser clean-up**, last, once old code is gone.

### Research Flags

- **API split:** needs planning research on local development with two Workers and on forwarding OAuth cookies.
- **Drizzle v1:** needs a read-only check of remote migration bookkeeping.

## Confidence Assessment

| Area         | Confidence | Notes                                                   |
| ------------ | ---------- | ------------------------------------------------------- |
| Stack        | HIGH       | Read from package sources and registry metadata         |
| Features     | HIGH       | Defined by the standard                                 |
| Architecture | MEDIUM     | APIs verified; two-Worker local development not yet run |
| Pitfalls     | HIGH       | Migration failure and fix both reproduced locally       |

### Gaps to Address

- Hashes in the remote `drizzle_migrations` tables
- Two-Worker `alchemy dev` with the service binding
- Better Auth queries running on Drizzle v1 (peer range checked, tests not run)

## Sources

- Installed sources: `effect@4.2.1`, `@alchemy.run/cloudflare` and `@alchemy.run/sql@2.0.0-beta.88`
- npm registry: `drizzle-orm`, `drizzle-kit`, `@better-auth/drizzle-adapter`
- Local experiments: strict lint run, Drizzle Kit generation, Alchemy migration engine on SQLite

---

_Research completed: 2026-12-25_
_Ready for roadmap: yes_
