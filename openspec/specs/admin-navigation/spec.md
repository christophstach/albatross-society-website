# admin-navigation Specification

## Purpose

Let administrators open and move between admin pages without losing sight of the menu, their session or unsaved work.

## Requirements

### Requirement: Immediate admin frame

An admin page SHALL arrive with its menu, the administrator's identity and the page title already visible, without a full-page loading message.

#### Scenario: Opening an admin page

- **WHEN** an approved administrator opens or reloads any admin page except sign-in
- **THEN** the HTML sent by the server contains the menu, their name, their email and one main heading.

#### Scenario: Content still loading

- **WHEN** journeys, media or inquiries have not arrived yet
- **THEN** a loading message appears only in that content area and the menu stays usable.

#### Scenario: Identity stays private

- **WHEN** the server sends a page that contains the administrator's identity
- **THEN** the response is marked `no-store`, and public pages and the sign-in page contain no administrator identity.

### Requirement: Navigation without reload

Moving between admin pages SHALL keep the menu in place and replace only the page content.

#### Scenario: Following an admin link

- **WHEN** an administrator follows a link from one admin page to another
- **THEN** the address, document title, main heading and current menu item change without a document reload.

#### Scenario: Keyboard and screen reader use

- **WHEN** the new admin page appears after a move
- **THEN** focus is on its main content and the page has one main heading.

#### Scenario: Opening in a new tab

- **WHEN** an administrator opens an admin link with a modifier key or the browser's menu
- **THEN** the browser opens it in a new tab as usual.

### Requirement: Session changes during navigation

The site SHALL recheck the session after each move between admin pages without hiding the page while it waits.

#### Scenario: Session ended

- **WHEN** the recheck finds no valid session
- **THEN** the administrator is sent to sign-in.

#### Scenario: Access removed

- **WHEN** the recheck finds that the account is no longer approved
- **THEN** the administrator is sent to sign-in with the message that the account has no access.

#### Scenario: Recheck unavailable

- **WHEN** the recheck fails for another reason
- **THEN** the page stays visible, and each data request is still checked separately.

### Requirement: Unsaved work protection

The site SHALL ask for confirmation before leaving an admin page with unsaved journey or inquiry changes.

#### Scenario: Staying

- **WHEN** an administrator follows an admin link or uses the browser's Back button with unsaved changes and declines to leave
- **THEN** the address, page and entered values stay unchanged.

#### Scenario: Leaving

- **WHEN** the administrator confirms that they want to leave
- **THEN** the requested page opens and the changes are discarded.

#### Scenario: Closing or reloading

- **WHEN** the administrator closes or reloads the tab with unsaved changes
- **THEN** the browser shows its own warning.

#### Scenario: Nothing to lose

- **WHEN** there are no unsaved changes, or a save or deletion has just succeeded
- **THEN** the next page opens without a question.
