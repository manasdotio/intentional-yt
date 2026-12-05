---
title: "Intentional YT vs. uBlock Origin Custom Filters for YouTube (2026)"
slug: "intentional-yt-vs-ublock-origin-youtube-filters"
date: "2026-12-05"
modified: "2026-12-05"
author: "Manas"
description: "Should you maintain manual uBlock Origin cosmetic filters to hide YouTube Shorts and feeds, or use a dedicated focus extension like Intentional YT? Compare tradeoffs."
image: "/screenshots/cover-vs-ublock-filters.png"
---

# Intentional YT vs. uBlock Origin custom filters for YouTube

If you already run uBlock Origin, adding five lines to **My filters** feels like the cleanest solution on earth. Zero extra extensions, zero extra permissions, and open-source GPLv3 code you already trust.

For many power users, hand-rolled uBlock rules work great until they don't. Below is an honest comparison of what uBlock Origin handles cleanly by itself, where cosmetic rules break down over a year of YouTube updates, and when pairing uBlock Origin with Intentional YT makes sense.

![uBlock Origin custom filters vs Intentional YT comparison](/screenshots/cover-vs-ublock-filters.png "Comparing manual uBlock Origin cosmetic rules with Intentional YT focus controls")

## Feature comparison

| Capability | uBlock Origin (My Filters) | Intentional YT |
| --- | --- | --- |
| **Blocks video ads & cross-site trackers** | Yes (best in class) | No (use uBlock Origin for ads) |
| **Zero-flash Shorts & feed hiding** | Yes (when selectors stay current) | Yes (`document_start` CSS, maintained centrally) |
| **Redirect `/shorts/` URLs to standard player** | Requires custom redirect/scriptlets | Built-in single toggle |
| **15-video Home feed cap + finish line** | Fragile CSS `:nth-child` hacks only | Native observer + "You're all caught up" banner |
| **Daily watch-time limit + auto-pause** | Not supported | Built-in active-playback counter |
| **Scheduled work-hour profiles** | Manual filter edits | Built-in 1-click schedules |
| **Channel allowlist / keyword filters** | Requires procedural `:has-text()` rules per item | Dedicated UI + shareable 1-click JSON packs |
| **4-digit PIN + cooldown Focus Lock** | Anyone can uncheck "My filters" in 1 second | Built-in friction lock & cooldown timer |

## Where uBlock Origin is unbeatable

Let's be clear upfront: **Intentional YT is not an ad blocker, and you should keep uBlock Origin installed.** uBlock Origin strips pre-roll video ads, telemetry endpoints, and tracking pixels across the entire web with tiny memory overhead.

If all you ever want is a completely blank YouTube homepage and hidden right-hand recommendations, pasting a short community cosmetic rule into uBlock's dashboard works without adding another extension.

## Where hand-rolled cosmetic filters fall short

YouTube updates desktop containers (`ytd-rich-section-renderer`, `grid-shelf-view-model`, `ytm-shorts-lockup-view-model`) regularly across A/B experiments. Three practical limits show up quickly when you rely only on custom filter lines:

1. **You own the selector maintenance:** When Shorts suddenly reappear in Search results on a random Tuesday, you have to open the Element Picker, inspect the new Polymer container tag, debug `:has()` rules without accidentally hiding normal videos, and keep your rule list updated. Tracking what changed on our [YouTube Layout & Extension Changelog](/changelog) saves you from fixing selectors by hand.
2. **No time limits, schedules, or friction locks:** Cosmetic rules can hide an element, but they cannot count active video playback across tabs, warn you five minutes before your 45-minute budget ends, enforce weekday work hours automatically, or require a PIN + cooldown when you are tempted to turn everything off at midnight.
3. **Allowlists and 15-video caps get brittle:** Writing manual procedural uBlock rules to gray out every non-STEM channel in Search results or halt infinite continuation grids reliably while preserving your Subscriptions grid quickly turns into an unmaintainable config file.

## The clean setup most engineers settle on

Use both tools for what each does best:

* **uBlock Origin:** Network ads, sponsorship/tracker endpoints, and web-wide security hygiene.
* **Intentional YT:** YouTube-specific distraction removal (Shorts, 15-video Newspaper Mode, search cleanup, neutral video-frame thumbnails), Study Allowlists, and enforceable daily limits.

Zero overlap, zero telemetry from either tool, and zero maintenance headaches.

## Next steps

* Check how both extensions score in our [2026 Extension Privacy Ledger](/blog/open-source-youtube-extensions-without-tracking).
* Copy 1-click channel blocklists or Study Allowlists in the [Tools Library](/tools).
* Inspect the exact desktop surfaces hidden at `document_start` in our [14-Surface Shorts & Recommendation Audit](/blog/youtube-recommendation-and-shorts-surfaces-audit).
