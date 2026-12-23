---
version: "alpha"
name: "Albatross Society"
description: "Editorial print-inspired design system for private Iberian golf and cultural journeys, built on warm limestone, deep pine-charcoal, and burnished antique brass."
colors:
  primary: "#12241d"
  primary-variant: "#182922"
  on-primary: "#f7f4ee"
  secondary: "#785c2e"
  secondary-variant: "#5e4722"
  on-secondary: "#ffffff"
  background: "#f7f4ee"
  surface: "#ffffff"
  surface-container-low: "#efeae0"
  surface-container-high: "#e2dcd0"
  on-surface: "#15211c"
  on-surface-variant: "#48524d"
  outline: "#e2dcd0"
  outline-variant: "#cbc3b4"
  error: "#a23426"
  success: "#1f5f43"
  warning: "#8a5612"
  dark:
    background: "#0d1612"
    surface: "#182922"
    surface-container-low: "#12241d"
    surface-container-high: "#263932"
    on-surface: "#f3efe7"
    on-surface-variant: "#b2b9b4"
    on-dark-muted: "#d8d2c6"
    primary: "#f3efe7"
    on-primary: "#0d1612"
    secondary: "#c9b385"
    on-secondary: "#0d1612"
    error: "#f09086"
    success: "#7cc9a0"
    warning: "#e6b873"
typography:
  display:
    fontFamily: "Newsreader Variable, Newsreader, Georgia, serif"
    fontSize: "3.65rem"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  headline-lg:
    fontFamily: "Newsreader Variable, Newsreader, Georgia, serif"
    fontSize: "2.5rem"
    fontWeight: 400
    lineHeight: 1.16
    letterSpacing: "-0.02em"
  headline-md:
    fontFamily: "Newsreader Variable, Newsreader, Georgia, serif"
    fontSize: "1.8rem"
    fontWeight: 400
    lineHeight: 1.16
    letterSpacing: "-0.02em"
  title-lg:
    fontFamily: "Newsreader Variable, Newsreader, Georgia, serif"
    fontSize: "1.45rem"
    fontWeight: 400
    lineHeight: 1.36
    letterSpacing: "-0.02em"
  title-md:
    fontFamily: "Newsreader Variable, Newsreader, Georgia, serif"
    fontSize: "1.2rem"
    fontWeight: 400
    lineHeight: 1.36
    letterSpacing: "0em"
  body-lg:
    fontFamily: "Inter Variable, Inter, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.72
    letterSpacing: "0em"
  body-md:
    fontFamily: "Inter Variable, Inter, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.62
    letterSpacing: "0em"
  body-sm:
    fontFamily: "Inter Variable, Inter, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.62
    letterSpacing: "0em"
  label-md:
    fontFamily: "Inter Variable, Inter, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "0.015em"
  label-sm:
    fontFamily: "Inter Variable, Inter, system-ui, sans-serif"
    fontSize: "0.78125rem"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "0.06em"
  code-sm:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    fontSize: "0.78125rem"
    fontWeight: 400
    lineHeight: 1.72
    letterSpacing: "0em"
rounded:
  none: "0px"
  sm: "0.125rem"
  md: "0.25rem"
  lg: "0.375rem"
  xl: "0.5rem"
  full: "9999px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2rem"
  2xl: "3rem"
  3xl: "4rem"
  gutter: "3.5rem"
  section: "7rem"
  container-xl: "74rem"
motion:
  state-change:
    duration: "140ms"
    delay: "0ms"
    timingFunction: "cubic-bezier(0.4, 0, 0.2, 1)"
  surface-enter:
    duration: "220ms"
    delay: "0ms"
    timingFunction: "cubic-bezier(0.16, 1, 0.3, 1)"
  surface-exit:
    duration: "220ms"
    delay: "0ms"
    timingFunction: "cubic-bezier(0.4, 0, 1, 1)"
  media-settle:
    duration: "360ms"
    delay: "0ms"
    timingFunction: "cubic-bezier(0.16, 1, 0.3, 1)"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    padding: "0.75rem 1.5rem"
    height: "2.85rem"
  button-primary-hover:
    backgroundColor: "{colors.primary-variant}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    padding: "0.75rem 1.5rem"
    height: "2.85rem"
  button-primary-on-dark:
    backgroundColor: "{colors.dark.primary}"
    textColor: "{colors.dark.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    padding: "0.75rem 1.5rem"
    height: "2.85rem"
  button-secondary:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    padding: "0.75rem 1.5rem"
    height: "2.85rem"
  button-ghost-light:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label-md}"
    rounded: "{rounded.sm}"
    padding: "0.75rem 1.5rem"
    height: "2.85rem"
  site-header:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-sm}"
    height: "4.5rem"
    padding: "0rem 3.5rem"
  site-header-dark:
    backgroundColor: "{colors.dark.background}"
    textColor: "{colors.dark.on-surface}"
    typography: "{typography.body-sm}"
    height: "4.5rem"
    padding: "0rem 3.5rem"
  site-footer:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-sm}"
    padding: "4rem 3.5rem"
  section-subtle:
    backgroundColor: "{colors.surface-container-low}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    padding: "7rem 3.5rem"
  section-stone:
    backgroundColor: "{colors.surface-container-high}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.body-md}"
    padding: "7rem 3.5rem"
  section-stone-dark:
    backgroundColor: "{colors.dark.surface-container-high}"
    textColor: "{colors.dark.on-surface}"
    typography: "{typography.body-md}"
    padding: "7rem 3.5rem"
  section-dark:
    backgroundColor: "{colors.dark.surface-container-low}"
    textColor: "{colors.dark.on-dark-muted}"
    typography: "{typography.body-lg}"
    padding: "7rem 3.5rem"
  form-input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: "0.75rem 1rem"
  form-input-dark:
    backgroundColor: "{colors.dark.background}"
    textColor: "{colors.dark.on-surface-variant}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: "0.75rem 1rem"
  journey-card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.on-surface}"
    typography: "{typography.headline-md}"
    rounded: "{rounded.none}"
    padding: "2rem 0rem"
  admin-button-primary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.on-secondary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
    height: "2.5rem"
  admin-button-primary-hover:
    backgroundColor: "{colors.secondary-variant}"
    textColor: "{colors.on-secondary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
    height: "2.5rem"
  admin-button-primary-dark:
    backgroundColor: "{colors.dark.secondary}"
    textColor: "{colors.dark.on-secondary}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
    height: "2.5rem"
  admin-button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
    height: "2.5rem"
  admin-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.title-md}"
    rounded: "{rounded.lg}"
    padding: "1.5rem"
  admin-card-dark:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.on-surface}"
    typography: "{typography.title-md}"
    rounded: "{rounded.lg}"
    padding: "1.5rem"
  admin-badge-published:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.success}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: "0.25rem 0.5rem"
  admin-badge-published-dark:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.success}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: "0.25rem 0.5rem"
  admin-badge-coming-soon:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.warning}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: "0.25rem 0.5rem"
  admin-badge-coming-soon-dark:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.warning}"
    typography: "{typography.label-sm}"
    rounded: "{rounded.full}"
    padding: "0.25rem 0.5rem"
  admin-alert-error:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.error}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "0.75rem 1rem"
  admin-alert-error-dark:
    backgroundColor: "{colors.dark.surface}"
    textColor: "{colors.dark.error}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: "0.75rem 1rem"
---

# Design System: Albatross Society

## Overview

**Creative North Star: "The Iberian Field Ledger"**

Albatross Society designs private golf and cultural journeys across Iberia for groups of 2 to 12 guests. The interface reads like a quietly printed travel ledger rather than a resort brochure or booking SaaS: warm Iberian limestone pages, deep Atlantic pine-charcoal ink, unhurried editorial serif headlines, crisp hairline rules, and uncropped photographic plates that let championship fairways, coastal pines, and courtyard tables carry the atmosphere.

The design system powers two distinct surfaces built on a single CSS custom property architecture (`@packages/ui/src/styles/tokens.primitives.css` and `@packages/ui/src/styles/tokens.semantic.css`):

1. **Public Editorial Surface (`@apps/web/src/styles/components.css`):** A calm, de-boxed editorial experience in English (`en`), Simplified Chinese (`zh-Hans`), and Traditional Chinese (`zh-Hant`). Content breathes inside wide limestone margins separated by `1px` rules and tonal shifts—never floating card grids, SaaS pill badges, or flashy promotional banners.
2. **Admin Workspace (`@apps/web/src/styles/admin.css`):** An operational backstage console for managing journeys, media, and private inquiries. It inherits the exact palette and typefaces while trading editorial stillness for scanability, compact uppercase labels, subtle `1px` cards (`--shadow-sm`), and clear status indicators.

**Key Characteristics:**

- **Editorial poise over resort gloss:** Hairline rules (`1px`), unrounded photography (`0px`), and restrained typography replace decorative gradients, glowing CTAs, and boxed marketing widgets.
- **Material warmth in both light and dark modes:** Light mode sits on warm alabaster limestone (`#f7f4ee`), while dark mode shifts into deep coastal pine (`#0d1612` and `#12241d`)—never sterile pure white pages or flat neutral black.
- **Tri-script typographic parity:** Optical-size serif headings (`Newsreader Variable`) pair with neutral humanist sans body copy (`Inter Variable`) and dedicated CJK font stacks and generous line heights (`1.78`) for `zh-Hans` and `zh-Hant`.
- **Accessibility as craft:** WCAG 2.2 AA contrast across light, dark, and `forced-colors: active` modes, zero-motion fallbacks under `prefers-reduced-motion: reduce`, and strict keyboard focus visibility.

## Colors

The palette pairs warm Iberian limestone grounds with deep pine-charcoal ink and a single burnished antique brass accent, calibrated for WCAG 2.2 AA contrast across both light and dark themes (`@packages/ui/src/styles/tokens.semantic.css`).

### Primary

- **Deep Atlantic Pine (`#12241d`, hover `#182922`, foreground `#f7f4ee`):** Anchors primary public actions, dark editorial band backgrounds (`.section--dark`, `.site-footer`, `.admin-header`), and light-mode text selection. On dark sections and heroes, primary actions invert to warm limestone (`#f3efe7` with `#0d1612` text).

### Secondary (Accent)

- **Burnished Antique Brass (`#785c2e` in light mode, hover `#5e4722`, foreground `#ffffff`; `#c9b385` in dark mode, hover `#dbc89e`, foreground `#0d1612`):** Reserved strictly for editorial eyebrows, active tab underlines, numbered itinerary indices, link hover states, and primary actions in the Admin workspace. Verified at `>= 5.2:1` contrast on white, limestone, and stone surfaces.

### Neutral Surfaces & Ink

- **Light Grounds:** Warm Alabaster Limestone (`#f7f4ee`) is the default page ground (`--color-bg`); Warm Parchment (`#efeae0`) defines alternating subtle bands (`--color-bg-subtle`); Dressed Stone (`#e2dcd0`) backs image frames and stone sections (`--color-surface-stone`); Pure Paper (`#ffffff`) is reserved for elevated admin cards and table surfaces (`--color-surface`).
- **Light Ink & Hairlines:** Pine Charcoal (`#15211c`) for primary text (`--color-text`), Slate Sage (`#48524d`) for secondary copy (`--color-text-muted`), Limestone Rule (`#e2dcd0`) and Sand Hairline (`#cbc3b4`) for structural dividers, and Weathered Moss (`#666c68`) for interactive form control borders (`--color-control-border`).
- **Dark Grounds & Ink:** Night Pine (`#0d1612`) is the base dark canvas, stepping up through Deep Pine (`#12241d`), Clubhouse Slate (`#182922`), and Canopy Shadow (`#263932`). Dark-mode copy renders in Warm Linen (`#f3efe7`) and Muted Sage (`#b2b9b4`), with Sand Linen (`#d8d2c6`) for secondary captions on dark editorial bands.

### Semantic Status

- **Terracotta Danger (`#a23426` light / `#f09086` dark):** Form validation errors, destructive admin actions, and error banners.
- **Fairway Success (`#1f5f43` light / `#7cc9a0` dark):** Published journey badges, contacted inquiries, and confirmation alerts.
- **Ochre Warning (`#8a5612` light / `#e6b873` dark):** Coming-soon journey statuses and advisory admin banners.

### Named Rules

**The Quiet Brass Rule.** Never flood a section with brass fills; on public pages, antique brass appears only as eyebrows, active underlines, italic indices, and hover accents so Deep Atlantic Pine remains the unmistakable primary action color.

**The Adaptive Theme Parity Rule.** Every color must be consumed through semantic custom properties (`--color-*`), never raw hex values or primitives, so `[data-theme="light"]`, `[data-theme="dark"]`, `@media (prefers-color-scheme: dark)`, and `@media (forced-colors: active)` stay coherent without component-level overrides.

## Typography

**Display & Heading Font:** `Newsreader Variable` (`Newsreader`, `Georgia`, `Cambria`, serif), self-hosted via `@fontsource-variable/newsreader` (regular and italic) with `font-optical-sizing: auto` and `text-wrap: balance`. It provides calm, bookish authority at regular weight (`400`) without shouting.

**Body & UI Font:** `Inter Variable` (`Inter`, `system-ui`, sans-serif), self-hosted via `@fontsource-variable/inter`, preloaded in `@apps/web/src/Document.tsx`. It carries body copy, navigation links, labels, and tabular data cleanly at modest sizes.

**Monospace Font:** System monospace stack (`ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`) used exclusively for technical code fields in the Admin editor (`.admin-textarea--code`).

**Multilingual CJK Support:** `:root:lang(zh-Hans)` and `:root:lang(zh-Hant)` in `@packages/ui/src/styles/base.css` append platform-native CJK sans (`PingFang`, `Hiragino`, `Microsoft YaHei/JhengHei`, `Noto Sans CJK`) and serif (`Songti`, `Noto Serif CJK`) fallbacks, relax body line height to `1.78` (`--leading-cjk`), and reset heading letter spacing to `0em`.

### Hierarchy

- **Display (`display`):** `Newsreader Variable` regular (`400`), fluid `clamp(2.25rem, 4.4vw, 3.65rem)` (`3.65rem` desktop cap), line-height `1.1`, tracking `-0.02em`. Used solely for the single `<h1>` hero or page masthead (`max-inline-size: 16ch–18ch`).
- **Section Headline (`headline-lg`):** `Newsreader Variable` regular (`400`), fluid `clamp(1.75rem, 2.8vw, 2.5rem)` (`2.5rem` desktop cap), line-height `1.16`, tracking `-0.02em`. Used for `<h2>` section headings and closing statements.
- **Feature Headline (`headline-md`):** `Newsreader Variable` regular (`400`), `1.8rem` (`--text-3xl`), line-height `1.16`, tracking `-0.02em`. Used for journey card titles, itinerary stop titles, route chapter headings, and experience plates.
- **Title Large (`title-lg`):** `Newsreader Variable` regular (`400`), `1.45rem` (`--text-2xl`), line-height `1.36`, tracking `-0.02em`. Used for directory regions, seasonal calendar windows, process steps, and mobile drawer navigation links.
- **Title Medium (`title-md`):** `Newsreader Variable` regular (`400`), `1.2rem` (`--text-xl`), line-height `1.36`. Used for masthead brand wordmark, FAQ triggers, admin card titles, and italic footer taglines.
- **Body Large (`body-lg`):** `Inter Variable` regular (`400`), `1.0625rem` (`--text-lg`), line-height `1.72`. Used for hero subtitles, approach leads, page masthead leads, and editorial field notes.
- **Body Default (`body-md`):** `Inter Variable` regular (`400`), `1rem` (`--text-base`), line-height `1.62`, constrained to `54ch` (`--container-prose`) with `text-wrap: pretty`.
- **Body Small (`body-sm`):** `Inter Variable` regular (`400`), `0.875rem` (`--text-sm`), line-height `1.62`. Used for header navigation, directory details, itinerary specs, and admin tables.
- **Label Medium (`label-md`):** `Inter Variable` medium (`500`), `0.875rem` (`--text-sm`), line-height `1.05`, tracking `0.015em`. Used for public buttons, eyebrows, and text links—never forced uppercase on public prose eyebrows.
- **Label Small (`label-sm`):** `Inter Variable` semibold (`600`), `0.78125rem` (`--text-xs`), line-height `1.05`, tracking `0.06em`. Used for uppercase Admin buttons, table headers, form labels, and status badges; also used at weight `400`–`500` for quiet public metadata and locale links.

### Named Rules

**The Regular-Weight Serif Rule.** Set `Newsreader Variable` headings at weight `400` (regular) with tight tracking (`-0.02em`), using italic (`<em>` or `.field-note__heading`, `.itinerary-card__number`) for editorial cadence rather than heavy bolding.

**The 54-Character Measure Rule.** Constrain long-form prose paragraphs (`.section-lead`, `.approach__body`, `.privacy-prose`) to `54ch` (`--container-prose`) and display headlines to `16ch–18ch` so every page keeps book-like horizontal rhythm.

## Layout

Pages follow a single centered editorial container with fluid horizontal gutters and generous vertical section pacing defined in `@packages/ui/src/styles/tokens.primitives.css` and `@apps/web/src/styles/components.css`.

- **Containers:** Primary `.container` uses `min(100% - var(--layout-gutter) * 2, 74rem)` (`1184px` max, `--container-xl`). Narrow reading layouts (`.container--narrow`) cap at `46rem` (`--container-md`), with intermediate limits at `40rem` (`--container-sm`) and `62rem` (`--container-lg`).
- **Fluid Gutters & Vertical Rhythm:** Horizontal margins scale smoothly via `--layout-gutter: clamp(1.25rem, 5vw, 3.5rem)`. Standard sections breathe with `--space-section: clamp(3rem, 7vw, 7rem)` and compact bands with `--space-section-sm: clamp(2.5rem, 5vw, 4.5rem)`.
- **Modular Spacing Scale:** Base `4px` (`0.25rem`) increments (`--space-1` through `--space-32`), favoring `1.5rem–3rem` (`--space-6` to `--space-12`) between editorial blocks and `4rem` (`--space-16`) between asymmetric desktop columns.
- **Breakpoints (CSS `@media` reference widths):**
  - `sm`: `40rem` (`640px`) — horizontal highlight label/value pairs
  - `md`: `48rem` (`768px`) — 2-column forms, 2-up experience plates, 4-column journey facts, tabular parallel timeline, desktop footer split, header locale switcher visibility
  - `lg`: `64rem` (`1024px`) — full desktop navigation bar, asymmetric editorial spreads (`1.15fr / 0.85fr`, `1.05fr / 0.95fr`, `0.85fr / 1.15fr`), 3-column process & seasonal calendar grids, desktop directory table
  - `xl`: `80rem` (`1280px`) and `2xl`: `96rem` (`1536px`) — wide viewport bounds
- **Masthead & Safe Areas:** Sticky header maintains `4.5rem` (`72px`) height (`--header-height`), with `scroll-padding-top: calc(var(--header-height) + 1rem)` and `env(safe-area-inset-*)` padding on header, hero content, mobile drawer, and footer.
- **Logical Properties:** Layouts use CSS logical properties (`inline-size`, `block-size`, `padding-block`, `margin-inline`, `border-block-start`) throughout.

### Named Rules

**The Asymmetric Editorial Split Rule.** Desktop two-column spreads use intentional ratios (`1.15fr / 0.85fr` for photography vs. copy, `0.85fr / 1.15fr` for portrait spreads and inquiry info vs. form) rather than rigid 50/50 blocks.

## Elevation & Depth

The public website is deliberately **flat and tonal**—hierarchy is established through limestone/parchment/stone/pine background alternation and `1px` hairline borders rather than drop shadows. Shadows appear only for floating modal chrome and compact Admin surfaces.

**Shadow Vocabulary (`@packages/ui/src/styles/tokens.primitives.css`):**

- **None (`--shadow-none: none`):** Default for all public editorial sections, journey cards, directory tables, inquiry forms, and photographic plates.
- **Subtle Surface (`--shadow-sm: 0 1px 2px 0 rgb(13 22 18 / 0.06)`):** Reserved for Admin stat cards, Admin container cards, and active Admin filter tabs.
- **Floating Control (`--shadow-md: 0 8px 20px -6px rgb(13 22 18 / 0.1)`):** Available for compact elevated popovers or menus when needed.
- **Modal Drawer (`--shadow-lg: 0 20px 40px -12px rgb(13 22 18 / 0.18)`):** Applied to the slide-over `.mobile-drawer__panel` over a `rgb(13 22 18 / 0.6)` backdrop (`--color-backdrop`).

**Z-Index Scale:** `--z-base: 0`, `--z-sticky: 100` (headers), `--z-overlay: 200`, `--z-modal: 300`, `--z-toast: 400`, `--z-skip-link: 1000`.

### Named Rules

**The De-Boxed Public Surface Rule.** Never wrap public editorial cards, route maps, or inquiry forms in drop-shadowed boxes; separate them with top/bottom hairline rules (`--color-border` and `--color-border-strong`) and generous whitespace.

## Shapes

Albatross Society favors crisp, architectural print geometry—sharp corners for photography and barely softened edges for tactile controls.

- **Photography & Editorial Plates (`0px`, `--radius-none`):** All hero images, split features, experience plates (`3/2`), journey covers (`16/10`, `4/3`, `16/9`), and route map containers have sharp `0px` corners.
- **Public Controls (`2px` / `0.125rem`, `--radius-sm`):** Public buttons (`.btn`), header CTAs, menu toggles, form inputs, and radio option cards use subtle `2px` corners to feel pressed onto paper rather than bubbly.
- **Admin Controls (`4px` / `0.25rem`, `--radius-md`):** Admin buttons, navigation items, alert banners, tab containers, and form inputs use `4px` radii for clear operational affordance.
- **Admin Containers (`6px` / `0.375rem`, `--radius-lg`):** Admin cards, stat cards, and editor fieldsets use `6px` radii with `1px` borders.
- **Circular Indicators (`9999px`, `--radius-full`):** Restricted strictly to Admin status badges (`.admin-badge`), user avatar pills, loading spinners, and the `8px` active-page dot inside the mobile drawer.
- **Border Widths:** `1px` (`--border-width-thin`) for all structural hairlines and control strokes; `2px` (`--border-width-medium`) for focus rings, active tab underlines, and confirmation top rules; `3px` (`--border-width-thick`) for left-edge Admin alert accents.

## Motion & Micro-interaction

Motion is restrained, tactile, and quiet—never playful or bouncy (`@packages/ui/src/styles/tokens.primitives.css`, `@apps/web/src/styles/components.css`).

- **Fast State Change (`140ms`, `cubic-bezier(0.4, 0, 0.2, 1)`):** Admin button, nav link, tab, and input hover/border transitions.
- **Standard Surface Enter (`220ms`, `cubic-bezier(0.16, 1, 0.3, 1)`):** Header nav link underline sweep (`scaleX(0 → 1)` from left), mobile drawer panel entry via `@starting-style`, route map pin scaling (`scale(1.18)`), and FAQ plus-to-close icon rotation (`45deg`).
- **Media Settle (`360ms`, `cubic-bezier(0.16, 1, 0.3, 1)`):** Subtle `scale(1.015)` hover settle on `.journey-card__image`.
- **Scroll Reveal (`450ms`, pure opacity):** `[data-reveal]` elements transition opacity (`0 → 1`) with an optional `80ms` stagger (`data-reveal-delay="2"`)—zero vertical sliding or mechanical bounce.
- **Reduced Motion Compliance:** Under `@media (prefers-reduced-motion: reduce)`, semantic motion durations collapse to `0ms` (`--duration-instant`), scroll reveals stay permanently visible (`opacity: 1`), image zoom transforms and spinner animations disable cleanly.

## Voice & Content Strategy

The written voice mirrors a seasoned private travel consultant addressing discerning peers: understated, concrete, and unhurried (`@apps/web/src/i18n/dictionaries/en.ts`).

- **Specific over superlative:** Name exact places, courses, and rhythms ("Oitavos Dunes", "3 to 4 nights per base", "around 13:30 for lunch on the terrace") rather than hollow luxury clichés ("world-class", "unforgettable", "exclusive VIP").
- **Sentence-case clarity on public surfaces:** Public headings, buttons, and eyebrows use title or sentence case without aggressive ALL-CAPS shouting; uppercase tracking (`0.06em`–`0.1em`) is reserved for compact Admin operational controls and table headers.
- **Respect both golfers and companions:** Copy consistently balances championship golf with architecture, local tables, coastal walks, and small hotels so non-golfing partners are treated as equal travelers.
- **Trilingual parity:** Every public route and user-facing string maintains strict key parity across `en`, `zh-Hans`, and `zh-Hant`, with `tabular-nums` on itinerary numbers, step counters, and numeric data.

## Components

Shared primitives live in `@packages/ui/src/components/Button.tsx`, `@packages/ui/src/components/BrandMark.tsx`, and `@packages/ui/src/components/SectionHeading.tsx`; public page patterns live in `@apps/web/src/styles/components.css`; operational workspace patterns live in `@apps/web/src/styles/admin.css`.

### Buttons (`@packages/ui/src/components/Button.tsx`)

Crisp, architectural triggers with `2.85rem` (`~46px`) minimum tap height, `2px` radius (`--radius-sm`), `0.75rem 1.5rem` padding, and `Inter Variable` medium `0.875rem`.

- **Primary (`.btn--primary`):** Deep Atlantic Pine fill (`#12241d`) with warm limestone ink (`#f7f4ee`); hovers to `#182922`. Inside `.hero` and `.section--dark`, inverts to warm linen fill (`#f3efe7`) with deep pine ink (`#0d1612`).
- **Secondary (`.btn--secondary`):** Transparent surface with `1px` `--color-border-strong` border and primary text; hovers to full Deep Atlantic Pine fill with inverted text.
- **Ghost Light (`.btn--ghost-light`):** Transparent on dark photography/sections with translucent light border (`rgb(243 239 231 / 0.42)`) and `#f7f4ee` text; hovers to subtle translucent wash (`rgb(243 239 231 / 0.12)`) and solid light border.
- **Editorial Text Link (`.text-link`):** Inline `0.875rem` medium link underlined by a `1px` bottom hairline that turns antique brass on hover.
- **States:** Focus renders a `2px` solid `--color-focus-ring` outline with `2px` offset (`--color-text-on-dark` on dark surfaces). Loading buttons display an inline `0.9em` `.btn-spinner`.

### Brand Mark (`@packages/ui/src/components/BrandMark.tsx`)

A `32px × 32px` double-framed monogram (`AS` set in `Newsreader Variable`) inside a `2px`-radius deep pine square with antique gold stroke and inner hairline frame (`0.45` opacity). Pairs with the `translate="no"` brand wordmark in mastheads and footers.

### Navigation & Masthead (`@apps/web/src/components/SiteHeader.tsx`)

- **Site Header (`.site-header`):** Sticky `4.5rem` bar with blurred translucent background (`rgb(247 244 238 / 0.94)` light / `rgb(13 22 18 / 0.94)` dark) and `1px` bottom hairline. On the home route before scroll (`.site-header--overlay`), sits transparently over the hero scrim with light text and a frosted CTA.
- **Desktop Nav & Locale Switcher:** Three primary links with animated `1px` antique brass bottom-rule indicators, paired with a quiet plain-text locale switcher (`EN`, `简体`, `繁體`—no SaaS pill wrapper) and an `Inquire` CTA.
- **Mobile Drawer (`.mobile-drawer`):** Native `<dialog>` sliding in from inline-end (`min(82vw, 22rem)`) with `--shadow-lg`, numbered serif chapter links (`01`, `02`, `03` with italic active state and `8px` brass dot), a featured journey plate, full-width primary CTA, locale switcher, and quiet theme toggle.
- **Footer (`.site-footer`):** Full-bleed Deep Atlantic Pine (`#12241d`) surface with italic serif tagline, antique gold column headings, legal bar, locale links, and underlined theme switcher.

### Section Headings & Editorial Cards (`@packages/ui/src/components/SectionHeading.tsx`, `@apps/web/src/components/JourneyCard.tsx`)

- **Section Heading:** Stacks an antique-brass `.eyebrow`, balanced `Newsreader Variable` `<h2>`, `54ch`-capped `.section-lead`, and optional `1px` `.divider-ornament`.
- **Journey Card (`.journey-card`):** Borderless editorial entry bounded only by top (`--color-border-strong`) and bottom (`--color-border`) hairlines—no fill, no radius, no shadow. Combines an unrounded `16/10` (or `4/3` single-feature) cover plate with brass kicker, `1.8rem` serif title, summary, and primary CTA.
- **Route Atlas Explorer (`.route-explorer`):** Hairline-framed horizontal tab bar with `2px` brass active underline, borderless interactive SVG map of Iberia with scaling stop pins, `tabular-nums` step counter (`01 / 04`) + prev/next controls, and structured Golf / Table & Culture / Stay stop highlights.
- **Print Directories & Timelines (`.directory-table`, `.parallel-timeline`, `.faq-list`):** Responsive print-style hairline tables and accordions that collapse cleanly to stacked mobile rows while preserving semantic table headers and `+ → ×` rotating disclosure icons.

### Inquiry Form (`@apps/web/src/styles/components.css`)

Stationery-style borderless form anchored by a top `1px` strong hairline (`.inquiry-form`).

- **Inputs (`.form-input`, `.form-select`, `.form-textarea`):** `1rem` body text on `--color-bg`, `1px` `--color-control-border` (`#666c68`) stroke, `2px` radius (`--radius-sm`), `0.75rem 1rem` padding. Hover shifts border to `--color-interactive`; focus highlights with `2px` `--color-focus-ring`.
- **Radio Cards (`.form-radio-option`):** `2.85rem` minimum height, `2px` radius, hairline border; checked state tints surface with `8%` `--color-interactive` mix.
- **Errors & Confirmation:** Inline `0.78125rem` terracotta `.form-error` messages; submitted state replaces form with a `2px`-topped `.inquiry-success` dossier confirmation.

### Admin Workspace (`@apps/web/src/styles/admin.css`)

Operational backstage UI sharing the same token layer with denser typography and crisp containment:

- **Admin Header (`.admin-header`):** Deep pine sticky bar with uppercase tracking (`0.06em`) nav pills (`4px` radius), user avatar pill, and bordered sign-out button.
- **Admin Buttons (`.admin-btn`):** `2.5rem` height (`2rem` for `--sm`), `4px` radius, uppercase `0.78125rem` semibold labels. Primary actions use Burnished Antique Brass (`--color-accent`), secondary uses crisp `--color-surface` with `--color-border-strong`, danger uses outlined terracotta inverting on hover, and disabled states drop to `0.5` opacity.
- **Cards, Tables & Badges (`.admin-card`, `.admin-stat-card`, `.admin-badge`, `.admin-alert`):** `6px`-radius surface cards with `1px` border and `--shadow-sm`; uppercase full-pill status badges tinted at `10%` semantic color mix (`draft`, `published`, `coming-soon`, `new`, `contacted`, `archived`); left-bordered (`3px`) alert banners with `8%–10%` tinted backgrounds.

## Do's and Don'ts

### Do:

- **Do** consume every color, spacing, radius, type scale, and motion value through semantic CSS custom properties from `@packages/ui/src/styles/tokens.semantic.css` inside `@layer reset, tokens, base, components, utilities`.
- **Do** keep public photography unrounded (`0px`, `--radius-none`) and let hairline rules (`1px`) and tonal ground shifts (`#f7f4ee`, `#efeae0`, `#e2dcd0`, `#12241d`) structure layouts.
- **Do** set `Newsreader Variable` headings at regular weight (`400`) with `-0.02em` tracking and constrain prose measures to `54ch` (`--container-prose`).
- **Do** verify WCAG 2.2 AA contrast (`>= 4.5:1` for normal text) across light mode, dark mode, and `forced-colors: active`, and keep `prefers-reduced-motion: reduce` instant (`0ms`).
- **Do** maintain strict typographic and dictionary parity across `en`, `zh-Hans`, and `zh-Hant`, including CJK fallback stacks and `1.78` body line height.
- **Do** keep `DESIGN.md` synchronized with `@packages/ui/src/styles/tokens.primitives.css` and `@packages/ui/src/styles/tokens.semantic.css`, validating every edit with `pnpm lint:design`.

### Don't:

- **Don't** hardcode hex colors, pixel spacings, font stacks, or border radii in component CSS when a semantic token exists.
- **Don't** load external font CDNs; always self-host variable fonts via Fontsource (`@fontsource-variable/inter` and `@fontsource-variable/newsreader`) and preload critical `.woff2` assets in `@apps/web/src/Document.tsx`.
- **Don't** add drop shadows, rounded card boxes, or pill-shaped chrome to public editorial content—reserve `--shadow-sm` and `4px–6px` card containers for the Admin workspace and `--shadow-lg` for the mobile drawer.
- **Don't** use antique brass (`#785c2e` / `#c9b385`) as a large background fill on public pages; keep it for eyebrows, active indicators, hover accents, and Admin primary triggers.
- **Don't** add bouncy springs, parallax scroll hijacking, or vertical slide-up entrance animations; public reveals must remain pure opacity transitions.
- **Don't** introduce arbitrary uppercase tracking on public editorial eyebrows or prose headings where calm sentence or title case belongs.
