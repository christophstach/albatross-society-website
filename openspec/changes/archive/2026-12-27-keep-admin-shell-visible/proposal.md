# Proposal

## Why

Administrators see "Loading admin workspace…" on every admin page. The server has already confirmed their session before it sends the page, but it discards the answer, so the browser asks again and hides everything until it knows. Each menu click also reloads the whole site and repeats the wait.

## What Changes

- Show the menu, the administrator's name and the page title as soon as an admin page arrives.
- Keep the menu in place when administrators move between admin pages, and change only the content area.
- Recheck the session in the background after each move, without hiding the page.
- Ask for confirmation before a move inside the admin area discards unsaved journey or inquiry changes. Today only a page reload triggers this warning, and moves will no longer reload the page.
- Remove the "Loading admin workspace…" message and its translations. Lists keep their own short loading messages.

## Capabilities

### New Capabilities

- `admin-navigation`: how administrators open and move between admin pages, including session changes and unsaved work.

### Modified Capabilities

None. The `private-api` requirements for administrator access stay as they are.

## Impact

- **Administrators:** faster, steadier navigation. Page addresses, sign-in and permissions do not change.
- **Travelers:** no change to public pages.
- **Code:** `apps/web` only: admin routes and pages, `AdminShell`, `JourneyEditor`, `InquiryList`, `Document.tsx`, `server/admin-pages.ts` and the dictionaries.
- **API, database, dependencies and infrastructure:** no change.

## Approval

No part needs approval under AGENTS.md: there are no breaking or public API changes, schema edits, new dependencies or destructive operations. Pushing to `main` deploys staging, unless deployments are paused. A production deployment needs separate confirmation.
