---
title: "Enhancer for YouTube + Unhook in One Extension: Declutter and Speed Up YouTube"
slug: "enhancer-for-youtube-plus-unhook-in-one-extension"
date: "2026-11-15"
modified: "2026-12-05"
author: "Manas"
description: "Tired of stacking Enhancer for YouTube and Unhook? Learn why running multiple YouTube extensions causes layout shifts and browser lag, and how to combine them."
image: "/screenshots/og-enhancer-plus-unhook.png"
---

# Enhancer for YouTube + Unhook in one extension: declutter and speed up YouTube

Desktop YouTube setups often turn into a stack of browser extensions. You install Enhancer for YouTube so the video player fills your browser width without going full screen, then add Unhook or DF Tube to hide the home feed and Shorts. Throw in an ad blocker and SponsorBlock, and Chrome or Firefox is running four extensions on every video tab.

I am Manas, the developer of Intentional YT. Running several YouTube extensions at once causes noticeable browser lag and layout flicker, and you can get player resizing, feed hiding, and study controls in one tool instead.

## Why running multiple extensions slows down YouTube

YouTube runs as a single-page application on Google's Polymer framework. Clicking a video does not load a fresh page from scratch; internal scripts swap the video element, insert new recommendation rows, and resize the player container dynamically.

When you stack Enhancer for YouTube with a feed blocker like Unhook, both extensions inject content scripts into that environment and watch the page with `MutationObserver` callbacks. YouTube inserts a container, Extension A hides a feed item, and that mutation triggers Extension B to recalculate player dimensions or adjust wrapper heights. During the first two seconds of playback, that back-and-forth observer loop causes layout shifts, dropped frames, and visible jitter.

Each extension also holds open its own content scripts, background service worker ports, and injected stylesheets, increasing memory use per tab. When YouTube updates internal CSS classes every few months, separate extensions break in different ways and can conflict with one another.

## What most people use from both extensions

People who stack both extensions rarely touch most of their menus. From Enhancer, they usually want a wider theater-style player and a cleaner layout. From Unhook, they want to hide the home feed, Shorts shelves, sidebar recommendations, and comments. Running a full customization suite alongside a separate feed blocker just for those five habits adds overhead you do not need.

## How Intentional YT combines both workflows

I built Intentional YT around two engineering rules: zero npm dependencies and `document_start` CSS injection.

![Intentional YT settings overview](/screenshots/product-overview.webp "Intentional YT options for player controls, feed hiding, and focus limits")

Under the **Player** section, turning on **Expand player** widens the standard player to fill the browser window, much like theater mode in Enhancer, without running background audio compressors or custom control bars.

Instead of waiting for YouTube's JavaScript to paint recommendations and deleting them afterward, Intentional YT loads CSS rules at `document_start`. The home feed, Shorts shelves, sidebar suggestions, and end screens stay hidden before the browser draws them, so you do not see the homepage flash for half a second.

You also get focus controls that neither Enhancer nor Unhook provides: capping the home feed to 15 videos instead of a blank page, blocking specific channels and keywords even in guest windows, setting a daily watch limit that pauses playback, and locking rules behind Focus Lock with a PIN and mandatory cooldown.

## How to set up a unified YouTube layout

1. [Install Intentional YT](/) for Chrome, Edge, or Firefox.
2. Disable duplicate feed-hiding extensions like Unhook so their styles do not collide. You can leave specialized tools like uBlock Origin enabled.
3. Click the Intentional YT icon in your browser toolbar to open the popup.
4. Under **Feeds**, turn on **Hide Shorts** and set **Home page videos** to **Hide all** or **Limit to 15 videos**.
5. Turn on **Hide suggested videos beside player** to clear the right-hand sidebar during playback.
6. Under **Player**, turn on **Expand player** for automatic wide playback on every video.

```
Popup Quick Setup:
├── Feeds
│   ├── Home page videos: Hide all (or Limit 15)
│   ├── Hide Shorts: ON
│   └── Hide suggested videos beside player: ON
└── Player
    └── Expand player: ON
```

## Testing your browser performance

After turning off duplicate extensions, reload YouTube and open a few videos. Pages should load smoothly without the sidebar jumping around or thumbnails popping in after the video starts. All settings stay local in your browser with zero external tracking.

## Related guides and presets

* [Compare Intentional YT, Unhook, and UnTrap](/blog/intentional-yt-vs-unhook-vs-untrap)
* [Browse 1-click focus presets in the Tools Library](/tools)
* [How to hide YouTube Shorts and recommendations](/blog/hide-youtube-shorts-and-recommendations)
