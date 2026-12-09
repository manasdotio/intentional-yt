# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Overwhelmed learners, students, and developers**: People who need YouTube for lectures, tutorials, documentation, and technical walkthroughs without getting pulled into Shorts or infinite algorithmic feeds.
- **Mindful / ADHD-conscious desktop users**: People who want gentle, structural guardrails (feed caps, neutral thumbnails, daily watch limits, focus locks, and scheduled blocks) instead of brittle willpower or total site bans.
- **Privacy-conscious extension evaluators**: People comparing YouTube blockers (Unhook, UnTrap, DF Tube, site blockers) who inspect browser permissions and reject telemetry or mandatory accounts.

## Product Purpose

Intentional YT turns desktop YouTube into a calm, search-first, user-controlled utility by suppressing algorithmic feeds, Shorts shelves, and clickbait noise while providing local time limits, filtering, and commitment tools—without requiring an account or sending usage analytics.

## Positioning

Unlike delayed DOM-mutation blockers that briefly flash distracting recommendations before hiding them, or heavy suites that require accounts or broad permissions, Intentional YT pairs zero-flash `document_start` CSS blocking, 26+ granular surface controls (including a 15-video Home Feed cap and neutral/hidden thumbnails), local-only playback budgets, and a zero-telemetry architecture restricted solely to `www.youtube.com` and `m.youtube.com` (`storage`, `alarms`, `contextMenus`).

## Operating Context

- **Extension Runtime**: Manifest V3 browser extension for Chrome, Edge, and Firefox (`ui/popup.html`, `ui/options.html`, `content/`, `background/`, `styles/blocker.css`) in 26+ languages, using native `browser.storage.local`.
- **Marketing & Documentation Site**: Next.js 16 App Router static site (`app/(site)/`) at `https://www.intentionalyt.me/` with landing page (`/`), curated tools/preset packs (`/tools`, `/tools/*`), persona guides (`/for/*`), static markdown blog (`/blog`, `/blog/*`), Pro overview (`/pro`), changelog (`/changelog`), privacy (`/privacy`), and uninstall feedback (`/uninstall`).
- **Mobile Discovery Context**: The extension targets desktop browsers only (no iOS/Android native YouTube app integration), so mobile visitors need an interactive preview plus a clear desktop-install handoff.

## Capabilities and Constraints

- **Core Free Forever Features**: Zero-flash surface blocking (Home feed hide or 15-video cap with caught-up banner, Shorts suppression & `/shorts` -> `/watch` redirect, sidebar & end-screen removal, autoplay disable, search cleansing, comments/chat/merch hiding, neutral/hidden thumbnails, grayscale), Channel & Keyword Blocklist/Allowlist with 1-click Quick Block, Focus Lock (4-digit PIN, Friction Phrase, Double Vault, Strict), active watch-time counter (4:00 AM configurable reset), break reminders, daily playback limits, and custom/preset schedules.
- **Pro Status (Current Confirmed Truth)**: Open Pro Preview (`PRO_PREVIEW_OPEN = true`) is currently active—upcoming Pro guardrails (Mindful Intent Gate breathing pause, One-Video commitment sessions, Study Allowlist schedules, and Deep Insights/Learning Share analytics) are unlocked free during Open Beta with zero external network requests. Paid Lifetime Pro (`$14.99` via Dodo Payments) and a 7-day local trial remain future/checkout-gated (`IS_LIVE_PRO_CHECKOUT`), so current landing visuals must not display misleading `+ TRIAL · 7D` badges alongside Open Beta messaging.
- **Technical & Site Constraints**: Zero external runtime dependencies in the extension; 0% telemetry in the extension; preserve all existing sub-routes (`/tools`, `/blog`, `/for/*`, `/pro`, `/privacy`, `/uninstall`), canonical metadata, and JSON-LD SEO structures (`npm run audit:seo`); responsive down to 320px without horizontal overflow.

## Brand Commitments

- **Name**: Intentional YT (`v3.0.0`)
- **Voice**: Calm, direct, honest, non-preachy, grounded in real product mechanics—never fear-mongering, gamified, or inflated with fabricated claims.
- **Protected Assets**: Official Chrome Web Store, Edge Add-ons, Firefox AMO, GitHub (`manasdotio/intentional-yt`), Ko-fi, and Google Forms feedback links in `src/config/constants.js`; real extension popup captures in `public/screenshots/` (must match current `Open Pro Preview` state and active light/dark themes).

## Evidence on Hand

- Real extension source (`manifest.json`, `ui/popup.html`, `styles/blocker.css`, `content/*.js`, `utils/licensing.js`).
- Real popup captures (`public/screenshots/hero-extension-light.webp`, `hero-extension-dark.webp`, `product-overview.webp`, `product-limits.webp`, `product-filters.webp`, `product-lock.webp`, `product-schedule.webp`) — note: current captures contain `+ TRIAL · 7D` header badge and `product-*` captures exist only in light mode, requiring fresh theme-matched captures aligned with Open Pro Preview.
- Illustrated calm watch artwork (`public/screenshots/hero-calm-landscape.webp`).
- Verified SEO & technical articles in `src/posts/` and curated packs in `src/data/curatedPacks.js`.
- **Absences not to fabricate**: No external user count badges, unverified star ratings, fake testimonials, or unmeasured speed numbers.

## Product Principles

1. **Demonstrate calm, don't add noise**: Every landing surface should feel as quiet and deliberate as YouTube after Intentional YT is turned on.
2. **Prove before persuading**: Show the Before/After transformation and real extension mechanics immediately rather than burying interactivity or relying on slogans.
3. **Verifiable privacy over claims**: State exact `manifest.json` permissions (`storage`, `alarms`, `contextMenus` on `youtube.com` only) and local-only storage rather than repeating vague badges.
4. **Honest Pro/Free transparency**: Make Free Forever capabilities and current Open Pro Preview (Free Beta) status unmistakable without contradictory UI badges.
5. **Respectful cross-device handoff**: Desktop visitors install in one click; mobile visitors experience the preview and get a clean way to copy/send the desktop install link.
