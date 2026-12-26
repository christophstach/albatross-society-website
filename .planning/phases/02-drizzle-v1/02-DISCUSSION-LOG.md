# Phase 2: Drizzle v1 - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-26
**Phase:** 02-drizzle-v1
**Areas discussed:** Seeding, Damaged content, Remote check

---

## Seeding

| Option                            | Description                                                                               | Selected |
| --------------------------------- | ----------------------------------------------------------------------------------------- | -------- |
| Only if no journeys (recommended) | Fresh databases get the journey; a deleted Across Iberia stays deleted while others exist | ✓        |
| If Across Iberia is missing       | A simple `INSERT OR IGNORE`, which could bring it back once                               |          |

**User's choice:** Only if no journeys

## Damaged content

| Option                    | Description                                                   | Selected |
| ------------------------- | ------------------------------------------------------------- | -------- |
| Hide that journey         | Other journeys stay visible, its own page returns "not found" | ✓        |
| Show an error             | Every page that needs journey data fails visibly              |          |
| Hide it, flag it in admin | As the first option, with a marker in the admin list          |          |
| You decide                | Chosen during planning                                        |          |

**User's choice:** Hide that journey

## Remote check

| Option                            | Description                                           | Selected |
| --------------------------------- | ----------------------------------------------------- | -------- |
| Yes, both databases (recommended) | One read-only SELECT on staging and one on production | ✓        |
| Staging only                      | Production checked before its next manual deploy      |          |
| I'll run it myself                | The user runs the command                             |          |

**User's choice:** Yes, both databases

---

## Decided autonomously

[auto] [Versions] — Q: "Which Drizzle version?" → Selected: "the same exact v1 release candidate for both packages" (reversible technical — decided autonomously: only a version number changes)
[auto] [Indexes] — Q: "Which indexes?" → Selected: "three indexes for the inquiry and journey lists" (reversible technical — decided autonomously: an index can be dropped without touching data)
[auto] [Decoding] — Q: "Which schemas decode JSON columns?" → Selected: "derived row schemas plus the existing journey schemas" (reversible technical — decided autonomously: internal code only)
[auto] [Batches] — Q: "Where is `db.batch()` used?" → Selected: "only where one operation makes several writes" (reversible technical — decided autonomously: internal code only)

## Deferred Ideas

- Marking damaged journeys in the admin list
