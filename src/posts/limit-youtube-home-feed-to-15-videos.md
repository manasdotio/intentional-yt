---
title: "How to Stop Infinite Scroll on YouTube Home"
slug: "limit-youtube-home-feed-to-15-videos"
date: "2026-10-31"
modified: "2026-12-31"
author: "Manas"
description: "Keep the first 15 recommendations on YouTube Home and stop infinite scrolling. See the setting in Chrome, Firefox or Edge and how to turn it off."
image: "/screenshots/cover-15-video-cap.png"
---

# How to stop infinite scroll on YouTube and keep 15 recommendations

To give the YouTube homepage a stopping point, open **Intentional YT → Block → Home page videos** and choose **Show only the first 15**. You can still search for a video or go straight to your subscriptions.

The limit applies to the list on Home. If you want playback to pause after a set number of minutes, use a [daily YouTube time limit](/blog/set-youtube-daily-time-limit) instead.

## Set the 15-video limit in Chrome, Firefox or Edge

1. [Install Intentional YT](/#install-options) in your desktop browser. Reload any YouTube tabs that were open during installation.
2. Open [YouTube Home](https://www.youtube.com/) and click the extension in your browser toolbar.
3. In the **Block** tab, find **Home page videos**. Choose **Show only the first 15**.
4. Scroll to the bottom of the grid. When the limit is active, you'll see “You're all caught up” where the next set of recommendations would usually appear.

![Intentional YT's Block tab with Home page videos set to Show only the first 15 and the feed limit message](/screenshots/home-feed-limit.png "The Home page videos menu controls how many recommendations you see. The message below the grid marks the end of the feed.")

Want to see the difference first? [Try the 15-video setting in the interactive demo](/?preview=cap#demo).

## How to bring back the full feed

Open the same **Home page videos** menu and choose **Show all**. You can change this setting without turning off the rest of the extension.

| Home page videos | What happens on YouTube Home |
| --- | --- |
| Show all | YouTube can load more recommendations as you scroll. |
| Show only the first 15 | The grid ends after the first 15 video slots. |
| Hide all | The recommendation grid disappears. You can still use search. |

If you only want uploads from channels you follow, choose **Hide all** and leave **Hide subscriptions** off. You can also [hide Shorts in Subscriptions](/blog/hide-shorts-youtube-subscriptions) while keeping regular uploads.

## Why do I see fewer than 15 videos?

The extension counts the first 15 video slots before applying your filters. Say you've [blocked a channel](/blog/block-youtube-channels-from-search-results) that appears twice in those slots. You could see 13 videos because the extension leaves those two out without pulling in replacements. A [keyword filter](/blog/hide-youtube-videos-by-keyword) can have the same effect.

If you don't see any recommendations, check whether **Home page videos** is set to **Hide all**. Selecting the Balanced or Zen preset can switch it back to that setting.

## Can I change the limit to 5 or 10?

The cap is fixed at 15. The **Anti-Shorts** preset also applies this cap, hides Shorts, opens Shorts links in the regular player and turns off autoplay. Change the menu directly if you only want to limit the homepage.

## Does this stop scrolling in the Shorts player?

The homepage limit only affects Home. To avoid the scrolling Shorts player, turn on **Open Shorts as Normal Videos**. The [guide to hiding Shorts and recommendations](/blog/hide-youtube-shorts-and-recommendations) explains the other controls. These browser settings don't change the YouTube phone app.

If Home keeps loading more rows after you set the limit, reload the tab and check the menu again. If it still happens, [send me your browser and extension version](https://forms.gle/EFixUed5F5bmVvFX7).
