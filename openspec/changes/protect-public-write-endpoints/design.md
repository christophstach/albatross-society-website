# Design

## Context

See proposal.md for motivation. All API requests pass through `apiRouterMiddleware`. `authContext` in `auth.ts` already checks the origin for sign-in, logout and admin operations, while `POST /api/inquiries` has no origin check and calls `request.json()` without a limit. Media uploads read the whole form before `MAX_MEDIA_FILE_SIZE` applies. Better Auth keeps its own database-backed limit for sign-in.

## Goals / Non-Goals

**Goals:**

- Apply one admission policy to every mutation, before parsing or authentication.
- Keep the policy portable to the later API Worker.

**Non-Goals:**

- Strict global quotas, CAPTCHA, account changes or limits on reads.

## Decisions

### Admit writes in the router

Each mutation in the route table declares a quota group and a byte budget. A type requires both, so a new mutation cannot be registered without them. The router then runs these steps:

1. Compare `Origin` with `BETTER_AUTH_URL`. Missing or different values return 403. It equals `SITE_URL` on staging and production, but in local development only `BETTER_AUTH_URL` names the running site.
2. Reject a declared `Content-Length` above the budget with 413.
3. Check the rate limit. Exceeded quotas return 429 with `Retry-After: 60`, and a missing or failing binding returns 503.
4. Read the body through a counting stream that stops at the budget and returns 413.
5. Pass a request with the bounded body to the existing handler.

Checks inside each handler would be easier to forget. The origin check in `authContext` stays as a second guard for direct callers. The Google callback is a GET, so it skips admission.

### Quotas and budgets

| Group     | Operations                 | Requests per minute |                           Budget |
| --------- | -------------------------- | ------------------: | -------------------------------: |
| `inquiry` | Create inquiry             |                   5 |                           32 KiB |
| `auth`    | Sign-in, logout            |                  10 |                            4 KiB |
| `admin`   | JSON updates and deletions |                  60 |                          512 KiB |
| `upload`  | Media upload               |                  20 | 10 MiB plus 64 KiB for form data |

The inquiry budget fits the longest valid message with every character escaped. Each group is a `Cloudflare.RateLimit` binding in Alchemy. Namespace IDs are shared across the account, so staging and production need different values.

The key is `cf-connecting-ip`. Cloudflare advises against IP keys because several people can share one address, but anonymous callers have no better identifier. The quotas leave room for shared networks. A request without that header is allowed only in local development (`VITE_DEPLOY_STAGE` is `dev`), where it uses a fixed key. Elsewhere it returns 503.

### Send elapsed time from the form

The form sends `website` (the honeypot) and `elapsedMs`, measured with `performance.now()` from mount. The server requires an empty string and an integer of at least 3000. An absolute start time would fail when a visitor's clock is wrong. A signed server token would be harder to forge, but would need a secret in rendered pages and expiry handling. These fields only filter simple bots, and rate limits cover the rest.

The honeypot is visually hidden, has `tabindex="-1"` and `autocomplete="off"`, and is excluded from the accessibility tree. Neither field is stored. The timer restarts after "send another".

### Explain recoverable failures

The form maps 400, 413, 429 and other failures to localized messages in the existing alert region and keeps every value. New dictionary keys exist in all three locales. Error responses keep the current `{ error }` shape.

## Risks / Trade-offs

- [Quotas count separately in each Cloudflare location and are approximate] → Treat them as abuse reduction. Better Auth's database limit still applies to sign-in.
- [A page open during deployment sends no protection fields and gets 400] → The older form keeps its values and shows its general error, but sending works only after a reload. Deploy at a quiet time.
- [Autofill can finish within three seconds] → The message asks the visitor to wait briefly and send again.
- [A limiter outage blocks inquiries] → The spec chooses this. The form shows the existing "try again" guidance.

## Migration Plan

Deploy bindings, server and form together. Verify each rejection and one real inquiry on staging. Rolling back the Worker restores the previous contract and leaves unused bindings harmless.
