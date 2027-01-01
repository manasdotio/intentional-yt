---
title: "Hide YouTube Shorts and Recommendations"
slug: "hide-youtube-shorts-and-recommendations"
date: "2026-09-28"
modified: "2026-12-31"
author: "Manas"
description: "Hide YouTube's home feed, Shorts, and suggested videos on desktop. Set up Intentional YT for Chrome, Firefox, or Edge while keeping search and subscriptions."
image: "/screenshots/cover-hide-shorts.png"
---

# How to hide YouTube Shorts and recommendations on desktop

YouTube's homepage can get in the way when you already know what you want to watch. You came for a tutorial, but the recommendations are there before you've even typed a search.

To skip that feed, open Intentional YT and set **Home page videos** to **Hide all**. You can still search for videos and visit your subscriptions. **Hide Shorts** and **Hide Suggested Videos** are separate switches, so you can decide how much to hide.

I'm Manas, the developer of Intentional YT. This guide covers the desktop website; these settings won't change the YouTube phone app.

<div class="table-card" style="padding: 20px; margin: 24px 0;">
<p><strong>Want to try this setup?</strong><br>Choose your browser below. Once installed, you can pick which parts of YouTube to hide. You don't need an account.</p>
<div style="display: flex; flex-wrap: wrap; gap: 12px;">
<a class="btn btn-primary" href="https://chromewebstore.google.com/detail/intentional-yt/plhapakjiekkfhpjmhmjaplnbckpndbg">Install for Chrome</a>
<a class="btn btn-secondary" href="https://addons.mozilla.org/en-US/firefox/addon/intentional-yt/">Install for Firefox</a>
<a class="btn btn-secondary" href="https://microsoftedge.microsoft.com/addons/detail/intentional-yt-youtube-/jjgijacfockomgkhljkhalhapnloonbb">Install for Edge</a>
</div>
</div>

## 1. Install the extension and open its controls

Install Intentional YT from your browser's store using one of the links above. Then open YouTube and click the extension in your browser toolbar. If you're opening it for the first time, follow the setup prompts, then go to the **Block** tab.

It helps to pin the extension to your toolbar if you expect to change these settings often.

## 2. Hide the YouTube home feed and keep subscriptions

Set **Home page videos** to **Hide all**. In **Home & browsing**, leave **Hide subscriptions** off.

With this setting, the recommended videos on YouTube's main homepage disappear. You can still type a search, open a link someone sent you, or visit a favorite channel. The **Home** tab on a channel's page should stay available too.

| Where you browse | Before hiding the home feed | With Home page videos set to Hide all |
| --- | --- | --- |
| YouTube homepage | A feed of recommended videos | Homepage videos are hidden |
| Search | Search for a video or topic | Search remains available |
| Subscriptions | Browse uploads from channels you follow | Available when Hide subscriptions is off |
| Channel pages | Browse a creator's videos | Channel browsing remains available |
| A direct video link | Open and play a video | Video playback remains available |

If more disappears than you expected, check your other settings and whether a schedule set to **Force all protections on** is active. If hiding the home feed also blanks a channel's Home tab, check for an extension update. If it's still happening, send me the channel URL through the feedback link below.

### Hide Shorts and video recommendations too

Start with whichever part keeps pulling you away from what you came to watch:

| Control | Choose this when |
| --- | --- |
| Hide Shorts | You want to hide Shorts entry points in supported feeds, search results, and channel pages |
| Home page videos: Hide all | You want to search or visit subscriptions instead of browsing homepage recommendations |
| Hide Suggested Videos | You want to finish a video without browsing the suggested sidebar |
| Home page videos: Show only the first 15 | You want a smaller homepage feed with a stopping point |

![Intentional YT Block tab with Hide Shorts enabled, Home page videos set to Hide all, and suggested videos hidden](/screenshots/product-overview.webp "The Block tab with Shorts, homepage videos, and suggestions beside the player hidden.")

For tutorials, try hiding the home feed, Shorts, and suggestions beside the player. Leave the rest alone for now. If you miss browsing recommendations, switch **Home page videos** back to **Show all**, or [keep the first 15 videos and stop infinite scroll](/blog/limit-youtube-home-feed-to-15-videos).

## 3. Check your usual YouTube pages

Now visit the homepage, search for a video, and play it. Check that the sections you chose are hidden and that the parts you use still work. If YouTube was open during installation, refresh it first.

### Why do I still see Shorts after setting the limit to zero?

[YouTube's Shorts feed limit](https://support.google.com/youtube/answer/16671528?hl=en) lets you set the timer to zero in the app. That controls the reminder you get when you enter the Shorts feed. Individual Shorts can still appear elsewhere. For regular uploads from channels you follow, see [how to hide Shorts in Subscriptions](/blog/hide-shorts-youtube-subscriptions).

A shared Shorts link is a separate case. **Open Shorts as Normal Videos** tries to open the link in the regular player. [Some viewers report](https://www.reddit.com/r/youtube/comments/1ygdxyv/shorts_no_longer_viewable_through_regular_ui/) that YouTube sends them back to the Shorts player even after the address changes.

## What if Shorts or recommendations still appear?

YouTube puts recommendations in several places. If you've hidden the sidebar but still see a grid of videos when a video ends, there's another setting for that:

| What you still see | Setting to check |
| --- | --- |
| Suggested videos beside the player | Hide Suggested Videos |
| A grid after playback or clickable cards over the last few seconds | [Hide End Screens](/blog/hide-youtube-end-screens-as-viewer) in Advanced mode |
| Another video starts automatically | Disable autoplay |
| A Shorts link opens the vertical player | Open Shorts as Normal Videos |

You'll find these controls in the **Block** tab. The popup's search can help you find a setting by name. To stop YouTube from starting another video on its own, turn on **Disable autoplay** as well.

If the matching control is already on:

1. Check the extension's main switch and its access to YouTube in your browser's extension settings.
2. If the popup says **Protections Snoozed**, choose **Resume Now** to reapply your rules.
3. Review the selected preset and any active schedule, then reload YouTube. A schedule set to **Force all protections on** can apply more hiding rules than your usual setup.
4. Check for an extension update. If the problem remains, note whether it happens on the homepage, a search page, a channel, or a watch page.

YouTube changes its layouts, and sometimes the extension needs an update to catch up. If something still slips through, [send me feedback](https://forms.gle/EFixUed5F5bmVvFX7). Tell me which page it happens on, your browser and extension version, and which setting you turned on. A cropped screenshot helps too; leave out private account details.

## Keep subscriptions or a course playlist available

For a setup built around lectures and course playlists, follow [how to use YouTube for studying without blocking it completely](/blog/use-youtube-for-studying-without-distractions).

Working through a course? Leave **Hide playlist panel** off so the next lesson is easy to find. A playlist can still advance with autoplay off. To stop after one lesson, [open it outside the playlist](/blog/youtube-autoplay-off-still-playing).

If your playlist or subscriptions disappear despite those settings, check for an active schedule set to **Force all protections on**. It can temporarily hide those sections. Ordinary focus sessions use your chosen settings.

## Does this work inside the YouTube phone app?

No. This setup works on the YouTube website in Chrome, Firefox, or Edge on desktop. It won't change what you see in the YouTube app on your phone or tablet.

## If you're still watching longer than you meant to

Even with recommendations hidden, it's easy to keep going through a playlist. If you want a stopping point, you can [set a daily YouTube watch limit](/blog/set-youtube-daily-time-limit) as well.

For unwanted creators in your search results, see [how to block YouTube channels](/blog/block-youtube-channels-from-search-results).

You can try the controls in the [interactive demo](/) before installing. If you're weighing up other extensions, there's also a [comparison with Unhook and UnTrap](/blog/intentional-yt-vs-unhook-vs-untrap).
