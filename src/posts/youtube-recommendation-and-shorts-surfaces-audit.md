---
title: "YouTube Desktop Shorts & Recommendation Surface Audit (Q4 2026)"
slug: "youtube-recommendation-and-shorts-surfaces-audit"
date: "2026-12-05"
modified: "2026-12-21"
author: "Manas"
description: "Every place desktop YouTube injects Shorts, algorithmic shelves, and autoplay loops, documented from live DOM surfaces and CSS selectors as of December 2026."
image: "/screenshots/cover-surfaces-audit.png"
---

# YouTube desktop Shorts & recommendation surface audit (Q4 2026)

Most people assume hiding YouTube distractions means hiding two areas: the homepage grid and the watch-page sidebar. In practice, YouTube desktop spreads Shorts and algorithmic suggestions across 12 separate UI surfaces, which is why simple hide scripts keep letting rabbit holes slip through.

I maintain the CSS selectors for [Intentional YT](/), which injects rules at `document_start` to suppress these containers before the page paints. Below is the inventory of desktop YouTube's Shorts and recommendation surfaces documented in our ruleset as of December 5, 2026, along with why partial blockers break when YouTube shifts its layout.

## The 12 desktop distraction surfaces

| # | Page / Location | Surface | Why partial blockers miss it |
| --- | --- | --- | --- |
| 1 | Homepage (`/`) | Infinite recommendation grid (`ytd-rich-grid-renderer`) | Hiding individual cards leaves infinite scroll triggers (`ytd-continuation-item-renderer`) active |
| 2 | Homepage (`/`) | In-feed Shorts shelves (`ytd-reel-shelf-renderer`, `ytd-rich-shelf-renderer[is-shorts]`) | YouTube rotates between legacy `reel-shelf` and newer `grid-shelf-view-model` containers |
| 3 | Left navigation | Guide & Mini-Guide Shorts links | Lives in both expanded (`ytd-guide-entry-renderer`) and collapsed (`ytd-mini-guide-entry-renderer`) rails plus `yt-navigation-rail-item-view-model` |
| 4 | Left navigation | Explore, Trending & Premium promos | Separate `/feed/explore` and `/feed/trending` entries outside the main home feed |
| 5 | Search results (`/results`) | Algorithmic shelf injections | Rows like *"People also watched"*, *"For you"*, *"Previously watched"*, *"Related to your search"*, and *"Latest from channel"* sit inside `ytd-shelf-renderer`, `ytd-horizontal-card-list-renderer`, and `grid-shelf-view-model` |
| 6 | Search results (`/results`) | Shorts carousels, standalone Shorts cards & Shorts filter chips | Requires targeting both shelf wrappers and search filter chips (`yt-chip-cloud-chip-renderer`, `chip-shape`) |
| 7 | Channel pages | Channel `Shorts` tab & `Home` tab trailers | `yt-tab-shape` / `yt-tab-view-model` Shorts tabs and featured channel trailers auto-play when visiting a channel |
| 8 | Watch page (`/watch`) | Up Next sidebar (`#related`) | Mixes standard videos, Mix/Radio playlists, and embedded Shorts rows |
| 9 | Watch page (`/watch`) | Algorithmic Mix & Radio playlists | Auto-generated endless playlists across Home, Search, and Watch sidebars |
| 10 | Video player (during playback) | Hover previews, end-screen cards & creator overlays | Moving hover previews on cards plus clickable info cards in the final 20 seconds |
| 11 | Video player (after playback) | End-screen video wall & autoplay next | A 12-tile recommendation grid covers the paused player even when `#related` is hidden |
| 12 | Notifications & direct links | Notification Shorts entries & `/shorts/[id]` player | Opening a shared Shorts URL drops you into the vertical loop player (`ytd-shorts`) unless redirected to `/watch` |

## Why blockers keep breaking on YouTube desktop

An extension can hide Shorts on Tuesday and leak them again on Friday for three main reasons in YouTube's frontend code.

### Migration from `ytd-*` Polymer tags to `*-view-model` tags

YouTube used to wrap nearly every card in Polymer elements like `ytd-reel-shelf-renderer` and `ytd-compact-video-renderer`. Over 2025 and 2026, YouTube increasingly mixes legacy renderers with newer view-model tags such as `grid-shelf-view-model`, `yt-lockup-view-model`, `yt-shorts-lockup-view-model`, and `yt-guide-entry-view-model`. Blockers that only match older `ytd-*` selectors miss A/B test groups as soon as those tags roll out.

### Shared containers between normal videos and Shorts

In newer layouts, `grid-shelf-view-model` and `ytd-rich-section-renderer` wrap both ordinary video shelves and Shorts shelves. Hiding `grid-shelf-view-model` blindly can wipe out legitimate channel uploads or search results. Reliable rules check for Shorts evidence inside the container using `:has()` selectors, looking for `a[href*="/shorts/"]`, `[overlay-style="SHORTS"]`, or Shorts lockup components.

### Home vs. Channel route reuse in YouTube's SPA

YouTube does not run a full page load when you click from the homepage (`/`) to a creator's channel (`/@handle`). It reuses `ytd-browse` and `ytd-rich-grid-renderer` containers while swapping route state asynchronously. If a blocker hides `ytd-rich-grid-renderer` without distinguishing homepage routes from channel pages, opening a creator's **Videos** tab can blank out the channel.

## How Intentional YT handles these 12 surfaces

Waiting for JavaScript to delete elements after paint creates a visible half-second flash of thumbnails. To avoid that, Intentional YT classifies the current YouTube route synchronously on navigation (homepage vs. channel Home vs. search vs. watch) and sets `<html>` tokens at `document_start` (`iyt-no-home-feed`, `iyt-limit-home-feed`, `iyt-no-shorts`, `iyt-no-irrelevant-search`, `iyt-no-endscreens`) paired with rules in `styles/blocker.css`.

When you do not want a blank homepage, `limitHomeFeed` caps `ytd-rich-grid-renderer` at 15 cards (`nth-of-type(n+16)`) and stops pagination continuations with a finish marker.

You can try these controls in the [interactive simulator](/#demo), import the 15-video [Newspaper Mode preset](/tools/youtube-newspaper-mode), or read the [Shorts and recommendations setup guide](/blog/hide-youtube-shorts-and-recommendations).

For a practical example, see [how the search filter handled three YouTube searches](/blog/remove-people-also-watched-youtube-search).

## Surface audit changelog

* **Q4 2026 (December 5, 2026):** Initial 12-surface baseline published against Intentional YT v2.7.0 (`styles/blocker.css`), covering `*-view-model` Shorts lockups, `grid-shelf-view-model` search shelves, channel Home tab trailer isolation, and end-screen wall selectors.
