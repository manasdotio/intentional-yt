---
name: Intentional YT
description: Calm Mineral Archival Paper and Deep Intentional Teal system for a privacy-first desktop YouTube distraction blocker.
colors:
  mineral-paper: "#f5f7f6"
  mineral-subtle: "#e9efec"
  pure-surface: "#ffffff"
  intentional-teal: "#145345"
  intentional-teal-hover: "#0f4236"
  sage-wash: "#e5ece8"
  sage-accent-subtle: "#e3ede8"
  carbon-ink: "#141917"
  slate-secondary: "#434d48"
  slate-muted: "#525d58"
  verification-emerald: "#046c4e"
  distraction-crimson: "#b91c3c"
  distraction-crimson-subtle: "#fdf2f4"
  charcoal-moss: "#0e1211"
  charcoal-moss-surface: "#18201d"
  mint-teal-dark: "#4dd4a9"
  dark-ink: "#f2f5f3"
  dark-secondary: "#b4c0ba"
typography:
  display:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "clamp(34px, 4.3vw, 54px)"
    fontWeight: 800
    lineHeight: 1.07
    letterSpacing: "-0.032em"
  headline:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "clamp(26px, 3.6vw, 38px)"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.028em"
  title:
    fontFamily: "Bricolage Grotesque, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Public Sans, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.62
    letterSpacing: "0em"
  label:
    fontFamily: "JetBrains Mono, monospace"
    fontSize: "12.5px"
    fontWeight: 600
    lineHeight: 1.5
    letterSpacing: "0em"
rounded:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  pill: "9999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "26px"
  xl: "36px"
  section: "84px"
components:
  button-primary:
    backgroundColor: "{colors.intentional-teal}"
    textColor: "{colors.pure-surface}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 18px"
  button-primary-hover:
    backgroundColor: "{colors.intentional-teal-hover}"
  button-secondary:
    backgroundColor: "{colors.pure-surface}"
    textColor: "{colors.carbon-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "10px 18px"
  card:
    backgroundColor: "{colors.pure-surface}"
    textColor: "{colors.carbon-ink}"
    rounded: "{rounded.lg}"
    padding: "26px"
  card-tinted:
    backgroundColor: "{colors.sage-wash}"
    textColor: "{colors.carbon-ink}"
    rounded: "{rounded.lg}"
    padding: "26px"
  input:
    backgroundColor: "{colors.pure-surface}"
    textColor: "{colors.carbon-ink}"
    rounded: "{rounded.sm}"
    padding: "8px 12px"
  chip:
    backgroundColor: "{colors.pure-surface}"
    textColor: "{colors.carbon-ink}"
    rounded: "{rounded.sm}"
    padding: "8px 13px"
  nav:
    backgroundColor: "{colors.mineral-paper}"
    textColor: "{colors.carbon-ink}"
    rounded: "{rounded.pill}"
    padding: "8px 18px"
---

# Design System: Intentional YT

## Overview

**Creative North Star: "The Quiet Cutting Bench"**

Intentional YT pairs exposed browser-engineering candor with archival editorial restraint. Every viewport removes visual noise just as cleanly as the extension strips Shorts shelves, infinite feeds, and clickbait clutter from desktop YouTube. Instead of marketing hype, floating blobs, or glowing bento cards, layouts open immediately onto real toggles, tabular data, and native extension captures.

Light mode rests on calm Mineral Archival Paper (`#f5f7f6`) paired with Deep Intentional Teal (`#145345`); dark mode settles into deep Charcoal Moss (`#0e1211`) paired with clean Mint Teal (`#4dd4a9`). Both themes treat browser chrome — scrollbars, text selection tints, carets, and `<meta name="theme-color">` — as first-class surfaces.

**Key Characteristics:**
- Archival paper clarity: quiet off-white and charcoal-moss grounds that reduce glare next to pure `#ffffff` / `#18201d` elevated frames
- Exposed mechanism honesty: manifest permissions, CSS `document_start` mechanics, and Free Forever vs. Open Pro Preview tiers shown flatly without paywall ambiguity
- Strict visual restraint: no uppercase eyebrow kickers above headings, no nested card boxes, and no competing decorative shadows
- Single-focus interactive proof: immediate `Default YouTube` ↔ `Intentional YT ON` inspection before any promotional prose

## Colors

One functional deep-teal accent carries all affirmative controls across light and dark modes, while crimson is reserved strictly for before-state YouTube clutter, alerts, and warnings.

### Primary
- **Intentional Teal** (`#145345` light / `#4dd4a9` dark): Used for primary browser install buttons, active preset pills, active switches, and verified link affordances (`>= 4.5:1` contrast against surface ink `#ffffff` / `#081813`).
- **Intentional Teal Hover** (`#0f4236` light / `#6de0bc` dark): Direct stateful shift on primary CTAs without glowing shadows.

### Semantic & Surface Accents
- **Sage Wash** (`#e5ece8` light / `#162420` dark): Soft tonal surface for Open Pro Preview callouts, active workbench state chips, and Closing CTA backdrops.
- **Distraction Crimson** (`#b91c3c` light / `#fb7185` dark on `#fdf2f4` / `rgba(251, 113, 133, 0.14)`): Reserved solely for the unblocked `Default YouTube` comparison state, error messages, and active limit warnings.

### Neutral
- **Mineral Paper & Charcoal Moss Ground** (`#f5f7f6` light / `#0e1211` dark): Base document background tuned away from yellow cream or harsh cold slate.
- **Primary Paper Surface** (`#ffffff` light / `#18201d` dark): Used for primary interactive shells, manifest frames, and FAQ panels.
- **Ink & Stone Slate Text** (`#141917` / `#434d48` / `#525d58` light; `#f2f5f3` / `#b4c0ba` / `#96a49e` dark): Deep mineral ink hierarchy guaranteeing `>= 4.5:1` contrast on every resting and tinted surface.

**The Crimson Boundary Rule.** Crimson (`#b91c3c` / `#fb7185`) marks only unblocked YouTube algorithmic noise, input validation errors, or warning states. Never use crimson for decorative highlights or promotional badges.

**The Single-Accent Voice Rule.** Only one functional teal hue (`--accent-primary`) drives primary navigation actions, selected tabs, and checked switches; do not introduce secondary indigo, purple, or warm orange brand gradients alongside it.

## Typography

**Display Font:** `Bricolage Grotesque` (loaded via `next/font/google`, fallback `-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif`)
**Body Font:** `Public Sans` (loaded via `next/font/google`, fallback `-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif`)
**Label/Mono Font:** `JetBrains Mono` (loaded via `next/font/google`, `preload: false`, monospace fallback)

**Character:** Compact editorial geometry for headlines (`Bricolage Grotesque`) grounded by neutral archival grotesk prose (`Public Sans`) and tabular monospace (`JetBrains Mono`) wherever playback durations, budgets, or manifest permissions appear.

### Hierarchy
- **Display** (`800`, `clamp(34px, 4.3vw, 54px)`, `1.07` line-height, `-0.032em` tracking): Landing hero `<h1>` only; keeps desktop fold crisp in 2–3 lines with `text-wrap: balance`.
- **Headline** (`800`, `clamp(26px, 3.6vw, 38px)`, `1.15` line-height, `-0.028em` tracking): Band titles (`Workbench`, `TechnicalProof`, `Guides`, `FAQ`).
- **Title** (`700`–`750`, `18px`–`21px`, `1.25`–`1.38` line-height, `-0.02em` tracking): Proof cards, guide titles, popup notes.
- **Body** (`400`, `15px`–`16.5px`, `1.62` line-height, `52ch`–`70ch` measure): Explanatory subtitles, FAQ answers, and blog prose with `text-wrap: pretty`.
- **Mono / Label** (`600`–`700`, `12px`–`13px`, `tabular-nums`): Browser address bar, player timestamps (`14:22 / 27:40`), playback budgets (`35 / 45m`), and `manifest.json` inspection blocks.

**The Zero-Eyebrow Rule.** Never place uppercase kickers or micro-eyebrows above `<h2>` or `<h3>` headings. Let the heading weight and scale introduce the section, placing taxonomy metadata in footers instead.

## Layout

Sites share a centered `1180px` desktop container (`24px` gutter desktop, `18px` `<= 780px`, `16px` `<= 580px`) with sticky pill navigation (`top: 14px` desktop, `8px` mobile) and `html, body { overflow-x: clip; }` so sticky elements function cleanly down to `320px`.

- **Desktop & Tablet Grids**: Asymmetric `0.92fr / 1.18fr` Hero grid; `1.25fr / 0.95fr` Focus Workbench preview-to-control split; symmetric 2-column Technical Proof ledger; 3-column Research & Comparisons strip (`minmax(0, 1fr)`); `0.78fr / 1.32fr` sticky-head FAQ split.
- **Responsive Flow (`<= 1020px`, `<= 780px`, `<= 580px`, `<= 480px`, `<= 360px`)**: Multi-column grids stack cleanly to single-column below `1020px`. Between `360px` and `580px`, Hero primary and secondary actions sit on one horizontal row to keep `>= 50%` of `.hero-stage` inside the first mobile viewport (`390x844`); below `480px`, `.nav-install-btn` yields to the mobile drawer so `[Brand]` + `[Theme]` + `[Menu]` never clip; below `360px`, actions stack full-width.
- **Vertical Rhythm**: Generous `84px` section separation (`64px` on `<= 780px`), keeping at least `12px`–`24px` separation between controls and headings.

## Elevation & Depth

Surfaces establish hierarchy strictly through tonal ground contrast (`--bg` -> `--bg-subtle` -> `--surface`) and single-pixel architectural hairlines (`1px solid var(--border-strong)` / `1px solid var(--border-accent)`). Resting cards, preview stages, screenshots, and sticky navigation avoid diffuse drop shadows; elevation shadows appear exclusively on modal overlay sheets (`box-shadow: 0 22px 48px -12px rgba(0, 0, 0, 0.65)` dark / `0 20px 44px -14px rgba(20, 25, 23, 0.14)` light) with no border stroke.

**The Single-Surface Elevation Rule.** Never combine a `1px` border with a soft drop shadow on the same element ("ghost cards"). Declare depth with either a crisp hairline border OR an overlay shadow, never both.

**The Flat-Interior Ledger Rule.** Never nest rounded bordered boxes inside card shells. Partition internal areas (`manifest-ledger`, `tier-split`, `workbench-status-banner`, `workbench-empty`) with horizontal hairline dividers (`border-top` / `border-bottom`) or borderless spacing.

## Shapes

Restrained utilitarian corners calibrated by container hierarchy:
- **Outer Shells & Preview Frames** (`16px`–`20px`): `.hero-stage`, `.workbench-shell`, `.closing-calm`, `.proof-card`, `.visual-guide-card`.
- **Inner Interactive Controls** (`8px`–`12px`): Action buttons (`12px`), select/text inputs (`8px`), surface tabs and store chips (`8px`).
- **Full Pills** (`9999px`): Sticky header `.nav`, segment switches (`.hero-mode-toggle`, `.workbench-preset-btn`), filter removal chips, and starter pack tags.
- **Minimum Touch & Floor Bounds**: Interactive targets stay `>= 44px` tall on touch viewports; body metadata stays `>= 12px`; `h1`–`h3` headings stay free of clipping masks.

## Components

Every component favors tactile legibility over ornament, with crisp `2px` `--accent-primary` focus outlines (`outline-offset: 3px`) and selective CSS property transitions (`color`, `background-color`, `border-color`, `transform`) honored by `prefers-reduced-motion: reduce`.

### Buttons
- **Shape:** Gently rounded (`12px` standard, `9999px` pill inside navbar and switches).
- **Primary:** Intentional Teal fill (`#145345` light / `#4dd4a9` dark) with high-contrast label (`#ffffff` light / `#081813` dark), `10px 18px` padding (`min-height: 44px`, desktop Hero `48px` feel), and dark-tinted browser icon.
- **Hover / Focus:** Shifts to `#0f4236` (`#6de0bc` dark) with subtle `-1px` vertical lift; focus shows `2px solid var(--accent-primary)` ring.
- **Secondary:** Crisp `--surface` background with `1px solid var(--border-strong)`, shifting border to `--accent-primary` on hover.

### Chips & Segmented Switches
- **Style:** Pill containers (`border: 1px solid var(--border-strong)`, `3px` track padding on Hero toggle; standalone chips at `min-height: 44px`).
- **State:** Active state flips cleanly to `--accent-primary` with `--accent-primary-ink` (or `--accent-red` `#b91c3c` solely on active `Default YouTube` before-mode toggle).

### Cards & Technical Ledgers
- **Corner Style:** `16px` outer radius (`.proof-card`, `.visual-guide-card`) or `20px` flagship containers (`.hero-stage`, `.workbench-shell`, `.closing-calm`).
- **Background:** Crisp `--surface` (`#ffffff` / `#18201d`) or tinted `--story-wash` (`#e5ece8` / `#162420`) with `1px` border (`--border-strong` / `--border-accent`), zero box shadow.
- **Internal Structure:** Flat typography columns separated by `1px` horizontal rules (`border-top` / `border-bottom`); zero nested rounded inner boxes.

### Inputs & Select Controls
- **Style:** `min-height: 44px`, `8px` radius, `1px solid var(--border-strong)`, `--surface` background, `14px` text.
- **Focus:** `2px solid var(--accent-primary)` outline with `3px` offset and teal `caret-color`.

### Navigation
- **Style:** Sticky frosted pill bar (`background: var(--surface-glass)`, `backdrop-filter: blur(16px)`, `1px solid var(--border-strong)`, `border-radius: 9999px`), 6 primary links in `14px` medium weight (`Workbench`, `Architecture`, `Focus Tools`, `Pro Beta`, `Guides`, `FAQ`), theme button (`44x44px`), and UA-aware desktop store pill (hidden `< 480px` in favor of mobile drawer + Hero CTA).

### Signature Component: Live Protection Hero Stage
- **Behavior:** Interactive desktop browser stage pitting `Default YouTube` against `Intentional YT ON` with exponential ease-out (`cubic-bezier(0.16, 1, 0.3, 1)` `240ms`) cut-vs-kept reveal and lazy theme-synced `ui/popup.html` (`BETA`) inspection.

## Do's and Don'ts

### Do:
- **Do** declare depth once per element (`1px solid var(--border-strong)` on cards/stages OR diffuse shadow alone on overlay modals).
- **Do** enforce `overflow-x: clip` (never `overflow-x: hidden`) on `html, body` so sticky navigation and sticky FAQ headers remain pinned.
- **Do** keep typography cleanly balanced (`text-wrap: balance` on headings, `text-wrap: pretty` on descriptions) and enforce `min-height: 44px` across all buttons, tabs, links, and chips.
- **Do** pair `tabular-nums` (`JetBrains Mono`) on every time budget, video duration, and manifest readout, and theme `::selection`, `caret-color`, `scrollbar-color`, and `#meta-theme-color`.
- **Do** keep `Default YouTube` vs `Intentional YT ON` and `ui/popup.html` captures aligned with live extension truth (`Open Pro Preview` / `BETA`, `0% telemetry`, `youtube.com` hosts only).

### Don't:
- **Don't** place uppercase eyebrow kickers above `<h2>` or `<h3>` headings.
- **Don't** render nested bordered cards inside `.workbench-shell` or `.proof-card`, one-sided `border-left` accent stripes inside boxes, or `conic-gradient` / decorative ring charts where tabular metrics communicate clearly.
- **Don't** add `transition: all`, un-reduced transform animations, unverified user counts, `+ TRIAL · 7D` badges while `PRO_PREVIEW_OPEN = true`, or warm yellowish cream (`#f6f4ee`) grounds that clash with sage wash tokens.
