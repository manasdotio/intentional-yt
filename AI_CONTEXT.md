# Intentional YT — AI Context & Knowledge Base

License: current changes are source available under LICENSE, not open source. Historical MIT and third-party permissions remain unchanged.

> **Use this file as a ready-to-use context prompt for any LLM / AI tool to write social posts, Reddit threads, Product Hunt listings, release notes, documentation, or code contributions.**

---

## 📌 Executive Summary
- **Name**: Intentional YT - Block YouTube Shorts, Recommendations & Set Time Limits
- **Version**: 2.7.0
- **Tagline**: Take back your focus. Make YouTube an intentional tool, not an endless rabbit hole.
- **One-Liner**: A privacy-first browser extension (Chrome, Edge, Firefox) and Next.js web application that turns YouTube into a distraction-free, search-first utility by eliminating algorithmic rabbit holes, Shorts carousels, clickbait thumbnails, and infinite feeds.

---

## 🎯 Core Value Proposition
Traditional YouTube blockers either rely on rigid "all-or-nothing" blockers or sluggish JavaScript DOM mutations that briefly flash distracting clickbait content before hiding it.

**Intentional YT solves this with:**
1. **Zero-Flash CSS Blocking**: Visual blockers are enforced via high-specificity CSS injected at `document_start`, eliminating content flicker.
2. **Surgical Granularity (26+ Independent Controls)**: Keep subscriptions while hiding home feed recommendations; hide comments but keep descriptions; hide sidebar recommendations while centering the active player.
3. **Simple vs. Advanced UI Modes**: Toggle between a streamlined Simple mode for essential controls and an Advanced mode providing complete access to all fine-grained toggles, accordion groups, and filter rules.
4. **Quick Focus Presets**: One-click switching between **Balanced**, **Anti-Shorts**, and **Deep Work (Zen)** modes with instant preview tooltips.
5. **Anti-Doomscroll Feed Limiter**: Option to limit the homepage feed to a single calm batch of 15 recommendations, stopping infinite scroll with a peaceful caught-up banner (`✦ You're all caught up • Feed limit active`).
6. **Deep Shorts Elimination & Redirection**: Completely suppresses YouTube Shorts across shelves, tabs, and search results, or automatically redirects Shorts URLs into standard `/watch` desktop video players.
7. **Dopamine De-stimulation**: Neutralize clickbait thumbnails with real video frames (`neutralThumbnails`) or clean placeholders (`hideThumbnails`), plus site-wide hardware-accelerated grayscale mode.
8. **Mindful Watch Tracking & Playback Budgets**: Local active playback meter (tracks HTML5 video playback, ignoring pause/buffer), customizable soft break reminder toasts, daily watch budgets with an early 5-minute warning, and midnight auto-resets.
9. **Focus Lock Shield (4 Unlock Methods)**: Protects against impulsive overrides during study or work sessions. Supports 4-Digit PIN, Friction Phrase (character-by-character typing with copy/paste disabled), Double Vault (PIN + Phrase), or Strict Commitment (irreversible during active sessions).
10. **Mindful Intent Gate (Pro)**: Interrupts autopilot tab opening with a calming breathing pause (3s to 15s) and an explicit goal prompt (Search, Study, Quick check, or Custom goal) with a quick "Close Tab" escape button.
11. **One-Video Sessions & Breaks (Pro)**: Locks YouTube viewing to a single chosen video in its original tab, followed by a mandatory 5-minute playback cooldown break.
12. **Pro Analytics & Learning Dashboard**: 3-KPI Overview Grid (Focus Streak, Daily Average, Learning Share), Segmented Activity Trends (7-Day Playback chart vs. 24-Hour Busiest Viewing Hours heatmap with 1-click schedule prefill), Channel Focus card with Study/Leisure tagging, and 1-click CSV/JSON export.
13. **Modern 6-Tab Popup & Full-Screen Options**: Clean sidebar navigation (**Block**, **Filters**, **Focus**, **Stats**, **Settings**, **About**), live search across all toggles, persistent 42px bottom watch bar, and a dedicated full-screen options tab.
14. **100% Local Privacy (0% Telemetry)**: Zero remote analytics, zero tracking pixels, zero external network requests. All preferences and playback metrics stay strictly sandboxed in `browser.storage.local`.
15. **Open Pro Preview (Beta)**: While pricing is disabled (`PRO_PREVIEW_OPEN = true`), upcoming Pro guardrails are unlocked free for testing and feedback with zero external network requests. Core distraction blocking remains Free Forever.

---

## ⚡ Quick Focus Presets

Users can switch focus modes instantly from the utility bar in the popup or simulator. Hovering over the dropdown displays a clear tooltip detailing what each mode configures:

| YouTube Element | 🟢 Balanced (Default) | 🟡 Anti-Shorts | 🟣 Zen (Deep Work) |
| :--- | :---: | :---: | :---: |
| **Home Feed** | 🚫 Hidden | ⏱️ Limited (15 videos) | 🚫 Hidden |
| **Shorts (All Surfaces)** | 🚫 Hidden | 🚫 Hidden (Redirect to `/watch`) | 🚫 Hidden |
| **Sidebar Recommendations** | 🚫 Hidden | ✅ Visible | 🚫 Hidden |
| **Autoplay & End Screens** | 🚫 Off | 🚫 Off | 🚫 Off |
| **Subscriptions Feed** | ✅ Visible | ✅ Visible | 🚫 Hidden |
| **Comments & Avatars** | ✅ Visible | ✅ Visible | 🚫 Hidden |
| **Video Playlists** | ✅ Visible | ✅ Visible | 🚫 Hidden |
| **Thumbnails** | ✅ Normal Color | ✅ Normal Color | 🚫 Hidden / Placeholder |
| **Search Injection Rows** | 🚫 Hidden | ✅ Visible | 🚫 Hidden |

- **Balanced**: Everyday intentional browsing. Removes algorithmic home and sidebar recommendations while leaving subscriptions, playlists, and comments accessible.
- **Anti-Shorts**: Targets short-form addiction. Completely strips Shorts and redirects Shorts URLs to the standard desktop player, while capping the home feed to 15 items and keeping normal YouTube features available.
- **Zen (Deep Work)**: Maximum distraction elimination. Converts YouTube into a silent, search-only research utility with thumbnails, comments, sidebars, and extra feeds stripped.
- **Custom**: Automatically activates whenever any individual toggle or setting is modified.

---

## 🎛️ Complete Feature Breakdown

### 1. Feed & Algorithmic Discovery
- `blockHomeFeed`: Replaces infinite homepage recommendations with a clean search interface.
- `limitHomeFeed`: Caps homepage recommendations to the first 15 videos, halts infinite scroll pagination, and displays the mindful caught-up banner (`✦ You're all caught up • Feed limit active`). Mutually exclusive with `blockHomeFeed`.
- `blockChannelHome`: Independently hides channel Home tab content (featured video and shelves, pausing hidden trailers) while keeping the channel header and other tabs (Videos, Playlists) accessible.
- `blockSubscriptionsFeed`: Suppresses subscription feed grid when intentional search-only browsing is desired.
- `blockExploreAndTrending`: Removes trending hubs, gaming, movies, and promotional sidebar menus.
- `homeRedirect`: When the home feed is hidden, optionally auto-redirects `/` to Subscriptions (`subscriptions`), Watch Later (`watchLater`), or History (`history`), or remains on the clean home screen (`none`).
- `disableHoverPreviews`: Disables automatic animated video preview playback when hovering over video cards.

### 2. Deep Shorts Suppression & Redirection
- `blockShorts`: Multi-surface suppression across homepage shelves, sidebar tabs, search results, channel tabs, and watch-page recommendations.
- `redirectShorts`: Automatically intercepts and rewrites `/shorts/[id]` URLs to `/watch?v=[id]`, loading videos in YouTube's standard desktop player with progress scrubbing, playback speed controls, and no infinite looping reels.

### 3. Search Results Cleansing
- `blockIrrelevantSearchResults`: Filters out algorithmic injection rows (*"People also watched"*, *"For you"*, *"Previously watched"*, *"Related to your search"*, and *"Latest from channel"* shelves).

### 4. Watch Page & Player Controls
- `fullWindowPlayer`: Expands and centers the video player into empty sidebar space for an immersive, theater-style distraction-free screen.
- `blockSidebar` & `blockRecommended`: Removes the "Up next" recommendation column and centers the video player.
- `blockMixPlaylists`: Hides endless automated "Mix" and "Radio" station playlists.
- `blockPlaylist`: Collapses playlist side panels during active viewing.
- `blockEndScreens`: Prevents recommendation videowalls and floating creator end cards from taking over during the final seconds of a video.
- `disableAutoplay`: Removes the autoplay video attribute and turns off YouTube's native autonav toggle switch.

### 5. Granular Metadata & Social Distractions
- `blockVideoInfo`: Hides the video title and primary metadata container below the player.
- `blockVideoButtons`: Strips Like, Dislike, Share, Download, Clip, and Save buttons.
- `blockChannelInfo`: Hides channel avatar, name, and subscriber count badges.
- `blockVideoDescription`: Suppresses the expandable video description box.
- `blockComments`: Completely removes the comment section.
- `blockLiveChat`: Disables live chat drawers and replay streams.
- `blockMerch`: Suppresses product carousels, store shelves, and shopping tags.

### 6. Visual De-stimulation & Dopamine Reducers
- `neutralThumbnails`: Replaces sensationalized clickbait thumbnails with clean mid-video frames auto-extracted from YouTube video assets (`hq2.jpg`), keeping titles and duration stamps intact.
- `hideThumbnails`: Replaces thumbnails with clean, calming geometric placeholders (with a 16:9 fixed aspect ratio) while preserving duration badges and titles.
- `grayscaleMode`: Applies a native hardware-accelerated grayscale filter across the entire YouTube interface.

### 7. Time Awareness, Focus Lock & Automation
- **Passive Active Watch Meter**: Accurately tracks active `<video>` playback seconds (ignoring paused time and buffering), writing in 5-second batches to protect storage.
- **Automatic Reset Hour**: Daily watch counters reset at a configurable hour (default `04:00` or midnight local time) via the WebExtension Alarms API.
- **Soft Break Reminder Toasts**: Gentle floating notification toasts at customizable intervals (e.g., 15m, 30m, 45m, 60m, 90m, or custom duration).
- **Daily Playback Budgets**: Daily watch quota locking video playback with a mindful pause overlay when exhausted. Includes an optional warning notification with 5 minutes remaining.
- **Focus Lock Shield (4 Unlock Methods)**: Protects settings against impulsive relaxation:
  - *4-Digit PIN*: Requires master PIN to start an unlocking cooldown timer (5m, 10m, 30m, 60m).
  - *Friction Phrase*: Forces character-by-character typing of a commitment phrase with copy/paste disabled (reflective, stoic, or custom phrase).
  - *Double Vault*: Requires both PIN authorization and full friction phrase typing.
  - *Strict Commitment*: Completely disables early unlocks during active Focus Sessions, Scheduled Blocks, or Daily Limits.
- **Scheduled Blocking Engine**: Automates quiet hours and work periods. Supports custom multi-day schedules (Mon–Sun), start/end time windows, and two modes:
  - *Full Block*: Replaces YouTube with a locked commitment screen until the scheduled window concludes.
  - *Strict Protections*: Forces all distraction blocks on while keeping intentional playback allowed.

### 8. Intentional YT Pro Features & Boundaries
- **Mindful Intent Gate**: When enabled, interrupts autopilot tab openings with a calming breathing pause (3s, 5s, 10s, 15s) and a clear intention prompt (Search, Study, Quick 10m check, or custom goal). Includes a quick "Close Tab" escape button and optional mid-session check-ins (every 15m to 60m).
- **Watch Only This Video**: Restricts playback to the chosen video in its originating tab, followed by a mandatory 5-minute playback break. Maximum session: 24 hours.
- **Pro Analytics & Learning Share**:
  - *Learning Share*: Calculated as `Study / (Study + Leisure)` tagged watch time today. Untagged watch time is excluded from the percentage and explicitly shown as unassigned minutes; it does not measure psychological concentration or distraction.
  - *Busiest Viewing Hours*: 24-hour playback heatmap displaying summed playback across the last 7 days per hour (not an average or a doomscroll measure). Includes 1-click schedule prefill.
  - *Focus Streaks*: Tracks consecutive days where watch time stayed below the daily limit (or under 30 minutes if no limit is configured).
- **Study Schedules**: Time-windowed Study Allowlist mode keeping Study-tagged channels visible while hiding distractions.
- **Data Export**: 1-click export of complete watch history to CSV or JSON.
- **Open Preview / Trial Engine**: During Open Pro Preview (`PRO_PREVIEW_OPEN = true`), Pro features are unlocked free with zero external requests and without consuming users' future 7-day reverse trial. When pricing launches later (`PRO_PREVIEW_OPEN = false`), new installs receive a 7-day automatic trial before reverting gracefully to Free Forever.
- **Features That Are Always Free**: Watch history, Focus streaks, Focus Lock (PIN mode), Channel/Keyword blocklists and allowlists, custom schedules, 1-click Schedule Profiles (Deep Work, Evening Wind-Down, Night Lockdown), and JSON settings backup/restore.

### 9. Channel & Keyword Filtering (Filters Tab)
- **Filter Modes**: Toggle between **Blocklist** and **Allowlist** modes.
- **Free Allowlist**: Video cards matching a channel OR keyword stay visible; other cards are either **Dimmed** (`✦ Dim`) or **Hidden** (`Hide`). If both lists are empty, all cards are shown. Filtering applies to video cards and does not prevent direct video URL navigation.
- `channelBlocklist` & `channelAllowlist`: Case-insensitive channel name or `@handle` client-side DOM matching across home feed, search results, and sidebar recommendations.
- `keywordBlocklist` & `keywordAllowlist`: Matches keywords in video titles and card description snippets. Matching ignores case; short entries (<=3 chars) use word boundaries, longer entries use substring matching. Full descriptions are not fetched.
- `enableQuickBlock`: Solid, high-contrast 1-click Block button displayed next to channel names on video cards for instant blocking without popup interaction.
- **Strictly Local**: Client-side text matching only, 0% telemetry, zero remote requests.

---

## 🧭 Extension Popup Architecture (6 Tabs)

```
┌─────────────────────────────────────────────────────────────┐
│ Header: [PRO Badge] [Simple / Advanced] [Options ↗] [Power] │
├───────┬─────────────────────────────────────────────────────┤
│ Tabs: │ Content Panel:                                      │
│ Block │ • 1st-Run Gentle Setup Card & Goal Wizard           │
│Filter │ • Quick Presets (Balanced, Anti-Shorts, Zen)        │
│ Focus │ • Real-Time Toggle Search & 3 Accordion Categories  │
│ Stats │ • Channel & Keyword Filters (Blocklist / Allowlist) │
│ Sett. │ • Focus Sessions, Intent Gate & Schedule Profiles   │
│ About │ • Analytics Dashboard, 3 KPIs, 7-Day & Heatmap      │
├───────┴─────────────────────────────────────────────────────┤
│ Footer: [Today: XX min] [======= Limit Progress ======]     │
└─────────────────────────────────────────────────────────────┘
```

1. **Block**: Live toggle search, preset dropdown with zero-space hover tooltip, common controls (Shorts, Home Feed choice, Suggested Videos, Expand Player), and 3 collapsible accordion categories (**Home & browsing**, **Watching a video** with fine-tune video details, and **Navigation & appearance**).
2. **Filters**: Blocklist vs. Allowlist modes, Dim vs. Hide unlisted cards, Channel Blocklist/Allowlist chips, Keyword Blocklist/Allowlist chips, and 1-Click In-Feed Quick Block toggle.
3. **Focus**: Focus sessions (15m, 25m, 45m, 60m, custom), "Watch only this video" Pro commitment, Mindful Intent Gate (Pro), Watch Time & Limits (Break reminders, Daily limit + 5-min warning), Focus Lock Shield (PIN, Friction Phrase, Double Vault, Strict), and Scheduled Focus Sessions with Schedule Profiles & custom schedule builder.
4. **Stats**: Today's playback hero card with real-time limit status, 3-KPI overview grid (Focus Streak, Daily Average, Learning Share), Segmented Activity Trends (7-Day chart vs. 24-Hour Busiest Viewing Hours heatmap), Channels & Learning Share card with interactive Study/Leisure tagging, and on-device CSV/JSON export.
5. **Settings**: Pro Membership status row, General preferences (About navigation, Theme switcher: Auto/Dark/Light, Language selector with 26+ languages, Onboarding Setup Wizard launcher), Data & Backup (JSON export/import, 1-Click "Share My Setup" preset link generator & importer, Reset Defaults confirmation modal).
6. **About**: Apple-style hero with app icon, version (`v2.7.0`), 100% Local privacy badge; Community & Support (Rate on Web Store, Support on Ko-fi, Feedback & Ideas form); Privacy & Architecture notes (Zero telemetry, Zero npm dependencies); Resources (GitHub repository, Privacy Policy).

---

## 💻 Landing Page Web Simulator
- **Live Interactive Replica**: Allows users to test the extension directly in the browser before installing.
- **Dual Theme Support (Light & Dark)**: Matches YouTube's authentic light (`#ffffff`) and dark (`#0f0f0f`) themes, coupled to the site's theme switcher and featuring an independent YouTube theme toggle (☀️ / 🌙).
- **Authentic Desktop UI**: Category chips bar (`All`, `Deep Work`, `Calculus`), creator avatars with verified badges (`✓`), video duration stamps, and realistic vertical 9:16 Shorts shelf.
- **Zero-Space Preset Tooltip**: Hovering the preset dropdown reveals snappy, concise mode descriptions identical to the extension popup.

---

## 🛠️ Tech Stack & Platforms

| Area | Technology |
| :--- | :--- |
| **Extension Standard** | WebExtensions Manifest V3 (Chrome, Edge, Firefox cross-browser compatible) |
| **Browsers Supported** | Google Chrome (Chrome Web Store Verified), Microsoft Edge (Edge Add-ons Verified), Mozilla Firefox (AMO Verified), Brave, Arc, Opera |
| **Extension Runtime** | Pure Vanilla JavaScript (ES2022) & CSS3. **Zero npm runtime dependencies**. Zero build step required. |
| **Styling & Injection** | High-specificity CSS rules injected at `document_start` to guarantee zero-flash blocking. |
| **State & Storage** | Native `browser.storage.local` with sequential FIFO write queue (`_writeQueue`) to eliminate concurrent storage write race conditions. |
| **Web & Landing Page** | Next.js 16 (App Router, SSG, Static Markdown Blog), React 19, Lucide Icons, Pure CSS custom property design system. |
| **Supported Locales** | 26+ languages: English, Spanish, French, German, Hindi, Arabic, Bengali, Chinese (Simplified & Traditional), Japanese, Korean, Portuguese (Brazil), Russian, Indonesian, Italian, Dutch, Polish, Romanian, Swedish, Vietnamese, Turkish, Ukrainian, Hebrew, Thai, Czech, Greek. |
| **Packaging** | `npm run package` or `./package.sh` compiles dual compliant bundles: `intentional-yt.zip` (Chrome/Edge with `service_worker`) and `intentional-yt-firefox.zip` (Firefox AMO with background `scripts`). |

---

## 🔗 Official Links & Metadata
- **Official Website**: https://www.intentionalyt.me/
- **Chrome Web Store**: https://chromewebstore.google.com/detail/intentional-yt/plhapakjiekkfhpjmhmjaplnbckpndbg
- **Microsoft Edge Add-ons**: https://microsoftedge.microsoft.com/addons/detail/intentional-yt-youtube-/jjgijacfockomgkhljkhalhapnloonbb
- **Firefox Add-ons (AMO)**: https://addons.mozilla.org/en-US/firefox/addon/intentional-yt/
- **GitHub Repository**: https://github.com/manasdotio/intentional-yt
- **Support on Ko-fi**: https://ko-fi.com/manasio
- **Feedback & Feature Requests**: https://forms.gle/EFixUed5F5bmVvFX7
- **Uninstall Feedback**: https://forms.gle/f3gpgv98ZrgfZPYdA
- **Author**: manasdotio (Manas Singh)
