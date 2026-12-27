# Design

## Context

See proposal.md for motivation. `ci.yml` and the `check` job in `deploy.yml` both run `pnpm check` on pushes to `main`. `public/_headers` applies only to static assets that Cloudflare serves without the Worker, and it has no content policy. The Worker sets its own headers in `middleware.ts`.

## Goals / Non-Goals

**Goals:**

- Keep one full check per commit and per release.
- Protect static responses without changing rendered pages.

**Non-Goals:**

- Changing GitHub environments, action pins, deployment permissions or the page policy.

## Decisions

### Keep the release check in `deploy.yml`

Remove the `push` trigger from `ci.yml`, leaving it as the pull request check. The `check` job in `deploy.yml` already blocks deployment and runs even when `DEPLOY_PAUSED` is set. Removing that job instead would let deployment start before a separate workflow finished. The job uses the same production stage and site address as the pull request check, so direct pushes also test that configuration.

Branch protection may name the CI job as a required check. It still runs on pull requests, so its job name stays unchanged.

### Restrict Drizzle and Alchemy versions by pattern

Add `allowedVersions: "/^\\d+\\.\\d+\\.\\d+(?:-(?:beta|rc)\\.\\d+)?$/"` to both Renovate groups. Named builds sort above newer numbered releases, so release age alone cannot exclude them. The Cloudflare group also contains `@cloudflare/workers-types`, whose stable versions match.

### Add a separate static policy

Static files need no scripts of their own, so `/*` in `_headers` gets:

`default-src 'self'; script-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'; form-action 'none'`

A policy on a script or font response does not restrict the page that loads it. Reusing the page policy is impossible because a static file cannot hold a per-request nonce.

### Mark non-production files by hostname

Add absolute-URL rules for `https://staging.albatross-society.com/*` and `https://:worker.:account.workers.dev/*` with `X-Robots-Tag: noindex, nofollow`. One file can then serve every stage. Generating `_headers` per stage would add a build step for the same result.

## Risks / Trade-offs

- [Paths forwarded from the Worker to static assets could receive two policies] → Middleware sets a policy only when none is present. Test one policy per response in a preview.
- [A direct push to `main` is checked only by Deploy] → That job already blocks release, and its failure is visible on the commit.

## Migration Plan

Apply this before `upgrade-drizzle-v1` so Renovate cannot propose a named build. Verify headers on staging. Revert the commit to roll back.
