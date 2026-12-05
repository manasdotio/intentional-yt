---
title: "Extension Privacy Ledger: 8 YouTube Tools Checked for Permissions & Network Calls (2026)"
slug: "open-source-youtube-extensions-without-tracking"
date: "2026-11-15"
modified: "2026-12-05"
author: "Manas"
description: "A dated privacy ledger comparing requested browser permissions, outbound network traffic, and source licenses across 8 YouTube focus and ad-blocking tools."
image: "/screenshots/og-open-source-privacy-extensions.png"
---

# Extension Privacy Ledger: 8 YouTube tools checked for permissions & network calls (2026)

Every YouTube extension asks Chrome or Firefox for access to `youtube.com`. That single host permission lets an extension rewrite video titles, read search queries, inspect what you watch, and send data off your device if the author chooses to do so.

Closed-source browser add-ons get bought out, transfer ownership, or add analytics quietly in minor updates. The ledger below tracks permissions, network requests observed during ordinary YouTube playback, source code visibility, and licensing across eight well-known tools as of December 2026.

I am Manas, the developer of Intentional YT. Intentional YT appears directly in this ledger alongside its uncomfortable exception: while the free core and local 7-day trial trigger zero outbound requests, activating an optional paid Pro license sends the license key to Dodo Payments for verification.

![Audited privacy criteria banner](/screenshots/og-open-source-privacy-extensions.png "Comparing requested permissions, source availability, and outbound network requests across YouTube tools")

## The 2026 Extension Privacy Ledger

| Tool | Role | Requested Permissions | Outbound Requests During Playback | Source & License | Checked |
| --- | --- | --- | --- | --- | --- |
| **Intentional YT** | Feed blocker, 15-video cap & daily timer | `storage`, `alarms`, `*://www.youtube.com/*`, `*://m.youtube.com/*` | **None** in Free mode or 7-day trial. Optional paid Pro key checks contact `live.dodopayments.com` | Source-available on GitHub (legacy commits MIT) | Dec 2026 |
| **uBlock Origin** | Ad and tracker blocker | Network filtering, storage, broad host access (`uBO` full / DNR in Lite) | **None** to third-party analytics (periodic filter-list updates only) | Open source (GPLv3) | Dec 2026 |
| **SponsorBlock** | Crowdsourced segment skip | `storage`, `*://*.youtube.com/*` | **Video ID hash/lookup** to SponsorBlock API for segment timestamps | Open source (LGPLv3) | Dec 2026 |
| **Return YouTube Dislike** | Dislike count estimates | `*://*.youtube.com/*` | **Video ID lookup** to community API for count estimates | Open source (GPLv3) | Dec 2026 |
| **FreeTube** | Standalone desktop client | Desktop OS file access (SQLite) | Scrapes public YouTube HTML or queries configured Invidious instance | Open source (AGPLv3) | Dec 2026 |
| **ImprovedTube** | 170+ YouTube UI tweaks | `storage`, `*://*.youtube.com/*`, `contextMenus` | Historically bundled Chrome analytics counters on extension settings | Public repo (custom hybrid AGPL license) | Dec 2026 |
| **Unhook** | Feed & sidebar CSS hiding | `storage`, `*://*.youtube.com/*` | CSS/DOM toggling locally in browser | Closed source | Dec 2026 |
| **UnTrap for YouTube** | 200+ UI toggles & PRO sync | `storage`, `*://*.youtube.com/*` (account/sync on Pro) | Account & sync traffic when using paid cross-device features | Closed source | Dec 2026 |

*Corrections welcome: if a tool updated its manifest permissions or open-sourced new builds after December 2026, send an update through the [feedback form](https://forms.gle/EFixUed5F5bmVvFX7) with store build details.*

## What the network and permission differences actually mean

### 1. Narrow YouTube host access vs. all-site permissions

Intentional YT restricts content scripts to desktop YouTube (`www.youtube.com`) and mobile web (`m.youtube.com`), excluding even `music.youtube.com`. General privacy tools like uBlock Origin require broad permissions to block cross-site trackers on every domain, which is expected for an ad blocker. If an extension only hides YouTube UI elements and still asks for `<all_urls>` or `cookies`, uninstall it.

### 2. Zero outbound requests vs. functional lookups

Look carefully at **why** an extension phones home before flagging it:

* **Functional lookups (SponsorBlock, Return YouTube Dislike):** These cannot operate without asking a community database for timestamps or counts matching the current video ID. Both publish their client and API assumptions openly.
* **Pro license checks (Intentional YT, UnTrap):** Intentional YT stays completely silent offline in Free mode and during its automatic 7-day local trial. Only entering a paid Pro key activates periodic checks against `https://live.dodopayments.com/licenses/*` (once per 24 hours, with a 30-day offline grace window), while watch history, filters, and daily budgets stay local. Full details live in the [Privacy Policy](/privacy).
* **Closed-source bundles:** When neither source nor clean build notes are public, verifying whether an update added behavioral analytics requires inspecting unpacked extension folders after every Chrome auto-update.

### 3. Zero-dependency builds make audits realistic

Even "public source" projects are hard to inspect if they ship bundled node dependencies compiled into unreadable 2MB minified files. Keeping Intentional YT written in plain browser JavaScript without npm runtime packages lets anyone open `content/blocker.js` or `background/background.js` in an unpacked folder and read what runs.

## How to verify any YouTube extension yourself

You do not need to trust a store badge or a landing page claim. Three quick checks show what an add-on does on your machine:

1. **Inspect `manifest.json`:** Check `permissions`, `optional_permissions`, and `host_permissions` inside Chrome's `chrome://extensions` directory or Firefox's `about:debugging`.
2. **Watch DevTools during normal browsing:** Press `F12` on YouTube, open the **Network** panel, filter by `Fetch/XHR`, and reload. Look for outbound calls to non-YouTube domains you do not recognize.
3. **Check `storage` size and keys:** Inspect whether lists and watch counters sit locally in `chrome.storage.local` rather than streaming to remote endpoints.

## Related resources

* Compare feature tradeoffs in [Untrap vs. Intentional YT vs. Unhook](/blog/intentional-yt-vs-unhook-vs-untrap) and [7 Unhook alternatives for 2026](/blog/best-unhook-alternatives-youtube-focus-extensions).
* See every desktop feed trap we test against in the [YouTube Recommendation & Shorts Surface Audit](/blog/youtube-recommendation-and-shorts-surfaces-audit).
* Track DOM selector updates on the [YouTube Layout & Extension Changelog](/changelog).
* Browse 1-click local presets in the [free Tools Library](/tools).
