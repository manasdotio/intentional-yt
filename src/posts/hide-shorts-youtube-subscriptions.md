---
title: "How to Hide Shorts in YouTube Subscriptions"
slug: "hide-shorts-youtube-subscriptions"
date: "2026-12-21"
author: "Manas"
topic: "Subscriptions"
description: "Keep regular uploads from the channels you follow while hiding Shorts on desktop. Check which switch to undo if your whole Subscriptions feed disappears."
image: "/screenshots/cover-subscription-shorts.png"
---

# How to hide Shorts in YouTube Subscriptions and keep regular uploads

To keep following a channel without seeing its Shorts, turn on **Hide Shorts** and leave **Hide subscriptions** off in Intentional YT. Then open [your Subscriptions feed](https://www.youtube.com/feed/subscriptions) on desktop. You can keep the channel's regular uploads without unsubscribing.

The similar names make these switches easy to mix up. The second one can hide the entire feed.

## Set it up on your computer

1. Open a channel you follow that posts both Shorts and regular videos. Pick one of each that you can recognize in Subscriptions.
2. [Install Intentional YT](/) in Chrome, Firefox or Edge. Reload any YouTube tabs that were already open.
3. Click the extension icon and open **Block**. Switch on **Hide Shorts**.
4. Clear the settings search, open **Home & browsing** and check that **Hide subscriptions** is off.
5. Go back to Subscriptions and look for the two uploads you picked.

![The Hide Shorts switch enabled in the Block tab](/screenshots/guide-blockShorts.webp "The smaller switch below Hide Shorts concerns playback when you open a link.")

The Shorts filter applies to other supported pages too, including search. There's no setting to hide Shorts only in Subscriptions while keeping them everywhere else.

## Two uploads from the same channel

We checked the extension's display rules in Chromium using a small local example. We gave a fictional bike repair channel two upload cards, with a regular watch link on one and a Shorts link on the other.

| Wheel Works upload | Before | After |
| --- | --- | --- |
| Repair lesson | Visible | Visible |
| Short | Visible | Hidden |

The channel name was identical. The link told the filter which card to hide. This example covers one layout. YouTube also groups Shorts into rows, and the way it marks a Short can change.

If both uploads disappear on your page, check whether you've [blocked the channel](/blog/block-youtube-channels-from-search-results) or enabled an allowlist. If the entire feed goes blank, check **Hide subscriptions** and any schedule that turns on all protections.

## Can I open Subscriptions instead of Home?

Yes. The simplest option is to bookmark [youtube.com/feed/subscriptions](https://www.youtube.com/feed/subscriptions). [YouTube's Subscriptions feed](https://support.google.com/youtube/answer/4489286?co=GENIE.Platform%3DDesktop&hl=en) collects uploads from channels you follow. Home mixes them with other recommendations.

To go there automatically, open the extension's Block tab, set **Home page videos** to **Hide all**, then choose **Subscriptions** under **Redirect Homepage**. Leave Hide subscriptions off.

## What about the zero-minute Shorts limit?

[YouTube's Shorts feed limit](https://support.google.com/youtube/answer/16671528?hl=en) controls what happens when you reach a time limit in the app's Shorts player. It's possible to set that limit to zero and still see a Short listed elsewhere. If you want to change what appears while browsing on your computer, use the [desktop feed controls](/blog/hide-youtube-shorts-and-recommendations).
