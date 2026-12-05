---
title: "Intentional YT vs. DF Tube & ImprovedTube: Which Should You Use in 2026?"
slug: "intentional-yt-vs-df-tube-improvedtube"
date: "2026-12-05"
modified: "2026-12-05"
author: "Manas"
description: "Comparing Intentional YT with DF Tube (retired after Chrome Manifest V2) and ImprovedTube (170+ player & theme tweaks). Honest tradeoffs for desktop YouTube."
image: "/screenshots/cover-vs-dftube-improvedtube.png"
---

# Intentional YT vs. DF Tube & ImprovedTube: What actually works in 2026

People searching for lightweight YouTube decluttering extensions almost always run into two names from older Reddit threads: **DF Tube** and **ImprovedTube**.

One of them is effectively retired, while the other is a Swiss Army knife built for customization rather than focus boundaries. Here is where both stand as of December 2026, and how Intentional YT compares.

![Comparison cover for Intentional YT vs DF Tube and ImprovedTube](/screenshots/cover-vs-dftube-improvedtube.png "Comparing Manifest V3 status, UI controls, and focus timers across Intentional YT, DF Tube, and ImprovedTube")

## Status check in 2026

| Extension | Store & MV3 Status | Best Feature | Watch Time Limits | Focus Lock / Friction |
| --- | --- | --- | --- | --- |
| **Intentional YT** | Active MV3 (Chrome, Firefox, Edge) | Clean feeds, 15-video cap & time boundaries | Built-in active playback timer | PIN + cooldown + strict locks |
| **DF Tube (Original)** | Removed from Chrome Web Store after MV2 phase-out | Simple distraction checkboxes | None | None |
| **ImprovedTube** | Active MV3 | 170+ quality, theme, hotkey & player controls | Auto-pause on tab change | None |

## What happened to DF Tube?

Original **DF Tube (Distraction Free for YouTube)** by *calkuta* ran on Google's legacy Manifest V2 architecture. When Chrome phased out Manifest V2 across desktop browsers, the original Chrome Web Store listing was deprecated and removed. While third-party forks appear occasionally under similar names, sticking with an unmaintained MV2 port leaves selectors outdated whenever YouTube changes its layout.

For former DF Tube users looking for an identical clean workflow on Manifest V3 (plus Shorts hiding, a 15-video homepage cap, and daily timers that DF Tube never shipped), Intentional YT is a direct drop-in replacement.

## ImprovedTube: unmatched customization vs. focus discipline

ImprovedTube (often styled "Improve YouTube!") is 100% free, donation-supported, and maintained with public source code under a custom hybrid license. Give it full credit where it shines:

* **Where ImprovedTube wins:** If you want YouTube to lock to 4K resolution automatically, apply a true black OLED theme, add playback speed hotkeys, pop out Picture-in-Picture players, or expand video chapters by default, ImprovedTube handles over 170 playback and UI tweaks that Intentional YT intentionally omits.
* **Where Intentional YT wins:** ImprovedTube is a customization suite, not a habit barrier. It does not offer a 15-video Newspaper Mode feed cap, Study-Exempt daily watch limits, 1-click work-hour blocking schedules, neutral midpoint frame thumbnails, or PIN-protected Focus Lock shields. And historically, ImprovedTube's Chrome settings panel bundled anonymous feature analytics, whereas Intentional YT has zero telemetry and zero dependencies.

## Can you use both together?

If you rely on ImprovedTube strictly for video quality forcing (like defaulting to 1440p) or custom keyboard shortcuts, you can turn off ImprovedTube's feed-hiding options and let Intentional YT handle Shorts removal, feed capping, blocklists, and daily watch budgets cleanly without CSS conflicts.

## Related resources

* See our full privacy audit across 8 extensions in the [2026 Extension Privacy Ledger](/blog/open-source-youtube-extensions-without-tracking).
* Compare minimalist toggle tools in [7 Unhook alternatives for 2026](/blog/best-unhook-alternatives-youtube-focus-extensions).
* Estimate what cutting algorithmic feeds saves in the [YouTube Screen-Time Calculator](/tools/screen-time-calculator).
