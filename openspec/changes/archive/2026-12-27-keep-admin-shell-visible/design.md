# Design

## Context

See proposal.md for the motivation.

- `protectAdminPages` checks `/api/auth/me` for every admin document request and keeps only the status.
- Each page renders its own `AdminShell`, which starts as `loading` and calls `/api/auth/me` again in the browser. Its children therefore never render on the server today.
- Admin links are plain `<a href>` elements, so each one loads a new document.
- `JourneyEditor` and `InquiryList` protect unsaved work with `beforeunload` only.
- Public journeys already travel from `event.locals` into a JSON script in `Document.tsx`. `client-setup.ts` awaits `router.load()` before hydration.

## Goals / Non-Goals

**Goals:** one session answer per document request, one shell that outlives page changes, and matching server and browser markup.

**Non-Goals:** sending journeys, media or inquiries with the page; caching lists between pages; a custom confirmation dialog; changes to sign-in or the API.

## Decisions

### Pass on the confirmed administrator

`protectAdminPages` stores the user that `CurrentAdminResponseSchema` accepted in `event.locals.adminUser`, declared in `env.d.ts`. `Document.tsx` embeds it as JSON in `<script type="application/json" id="admin-user">`, with `<` escaped like the journeys snapshot. The browser decodes it with the shared schema in an admin-only module, so public pages do not load the Schema runtime.

Alternative: keep the browser request and render a placeholder menu. That still shows an incomplete page and repeats the check.

### One layout route

A pathless layout route under `routes/admin/` renders `AdminShell` once with an `<Outlet />`. All admin pages except `/admin/login` become its children, and their addresses stay the same. Pages stop rendering `AdminShell`, and the active menu item comes from the current location.

The layout obtains the user in this order: `event.locals` on the server, the embedded JSON in the browser, then `/api/auth/me` if the JSON is missing or unreadable. The last step runs in `client-setup.ts` before hydration, next to the same recovery for journeys, so the markup still matches. A route loader can't do this: the router hands the server's finished routes to the browser and does not run their loaders again before hydration. If the request fails, the existing error with Retry appears.

Alternative: a persistent store with one shell per page. The menu would still be rebuilt on every move.

### Router links

Links between admin pages use the router's `Link`, which keeps normal new-tab behavior. "View Site" and "View Public Page" stay plain links that open a new tab. Sign-in and sign-out keep loading a new document, so no administrator data survives in memory.

The router no longer preloads scripts on hover. It reloads the page when a script is missing after a deployment, and hovering must not do that. Only admin pages use `Link`, so public pages are unaffected.

After a move, focus goes to `#main-content`. The first load does not move focus.

### Background recheck

The shell calls `getCurrentAdmin` when the pathname changes, not on first load and not when only the query changes, because the editors update the query often. A new move aborts the previous check. 401 uses the existing `returnToSignIn`, 403 opens `/admin/login?error=unauthorized`, and other failures change nothing.

This is for convenience. The boundary remains the API, which verifies the session for every data request.

### Unsaved changes

A shared helper wraps the router's `useBlocker` with `window.confirm` and covers links, Back and `beforeunload`. It replaces both existing `beforeunload` effects. It blocks only when the pathname changes, so filters and editor steps never ask.

Solid 2 batches signal writes, so a blocker could still read the old "unsaved" value when saving or deleting navigates straight away. The editor must apply the cleared value with `flush()` before it calls `onSaved` or `onDeleted`.

After a confirmed move whose script is missing, the router reloads the new address while the editor is still mounted. The helper remembers the confirmed address, so the browser does not ask a second time.

### Server rendering of admin content

Page content now renders on the server for the first time. `JourneyEditor` and `InquiryList` read `window.location.search` for their first state, which would differ from the server's. Both read the router location instead, which is the same on both sides.

A server-rendered editor could be typed into before its scripts run, and those edits would be lost. The editor is therefore `inert` until hydration completes.

### Appearance

The frame reuses the existing styles and adds no animation, so reduced motion, dark mode and forced colors are unaffected.

### Trust boundaries

The embedded identity goes only to the administrator it describes, in a `no-store` response. The website gains no binding or secret, and logs do not change.

## Risks / Trade-offs

- [Server and browser markup differ in components that never rendered on the server] → Test each admin page through server rendering and hydration, including addresses with a query.
- [Request data is not available while routes load on the server] → Read `event.locals` during rendering, as `journeysStore.ts` does.
- [State from one journey appears in another] → Key the editor by slug and test moving between two journeys.
- [An open tab outlives a deployment and cannot load a page's script] → The router loads the requested address as a document. This was checked in a browser with a missing script, with and without unsaved changes.
- [The confirmation looks plain] → Accepted. It is accessible and can be replaced later.

## Migration Plan

Deploy with the website. There is no data to migrate. To roll back, deploy the previous website version.
