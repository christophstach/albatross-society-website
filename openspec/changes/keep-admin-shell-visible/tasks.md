# Tasks

## 1. Confirmed administrator

- [ ] 1.1 Keep the confirmed user in `event.locals.adminUser`, and verify in `admin-pages.integration.test.ts` that only a valid 200 answer sets it
- [ ] 1.2 Embed the user in `Document.tsx`, and verify with an integration test that `<` is escaped, admin responses are `no-store`, and sign-in and public pages contain no identity
- [ ] 1.3 Add the browser reader with the `/api/auth/me` fallback, and verify valid, missing and malformed data in an integration test

## 2. Shared frame

- [ ] 2.1 Read the first state of `JourneyEditor` and `InquiryList` from the router location, and verify in their integration tests that `step`, `lang`, `status`, `q` and `inquiry` still work
- [ ] 2.2 Keep the journey editor `inert` until hydration completes, and verify it in its integration test
- [ ] 2.3 Add the pathless layout route, move every admin page except sign-in under it, remove `AdminShell` from the pages, and verify in an integration test that all addresses stay the same
- [ ] 2.4 Render `AdminShell` from the confirmed user, remove the loading state and `adminAuth.loading` from all three dictionaries, and verify in its integration test that the menu shows at once and that Retry works after a failed fallback
- [ ] 2.5 Verify with an integration test that the server HTML of each admin page has the menu, the identity and one `<h1>`, and that hydration reports no mismatch, including addresses with a query

## 3. Unsaved work

- [ ] 3.1 Add the shared leave-confirmation helper, and verify staying, leaving, Back, `beforeunload` and query-only changes in an integration test
- [ ] 3.2 Use it in `JourneyEditor` and `InquiryList` in place of their `beforeunload` effects, and verify in their integration tests that unsaved changes ask, and that a successful save or deletion does not

## 4. Navigation

- [ ] 4.1 Replace links between admin pages with router links, and verify in an integration test that a move keeps the same menu element and updates the title, heading and current item
- [ ] 4.2 Move focus to the main content after a move but not on first load, and verify it in an integration test
- [ ] 4.3 Recheck the session when the pathname changes, and verify 401, 403, an unavailable API and query-only changes in `AdminShell.integration.test.tsx`
- [ ] 4.4 Key the editor by slug, and verify in an integration test that moving between two journeys shows no values from the first
- [ ] 4.5 Check a move whose page script is missing, and verify that the requested page still opens
- [ ] 4.6 Add axe checks for the admin frame and pages, and verify that they pass

## 5. Integration

- [ ] 5.1 Run `pnpm dev`, and verify in a browser that every admin page opens and changes without a full-page loading message, and that the unsaved-changes question works with links and Back, in light and dark mode
- [ ] 5.2 Compare the public pages' scripts before and after, and verify that the Schema runtime was not added
- [ ] 5.3 Run `pnpm check`, and verify that it passes without warnings
