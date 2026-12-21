---
title: "How to Remove “People Also Watched” From YouTube Search"
slug: "remove-people-also-watched-youtube-search"
date: "2026-12-21"
author: "Manas"
topic: "Search results"
description: "Hide extra rows in YouTube search on desktop. See which results stay, when to use the Videos filter, and how to keep a useful row."
image: "/screenshots/cover-search-rows.png"
---

# How to remove “People also watched” from YouTube search

On desktop, open Intentional YT, choose Advanced, and search the Block tab for `extra sections`. Switch on **Hide extra sections in search**. This hides groups of recommendations that YouTube inserts between ordinary results, including supported layouts for “People also watched.”

The switch hides whole rows, including ones you might like. If your only complaint is the number of Shorts, try YouTube's own search filters first.

## Do you want fewer Shorts or fewer recommendations?

Say you're looking for a video on fixing a bike chain. You get a useful repair guide, a row of short clips and a bunch of suggested videos. You'd like the next full-length repair guide.

Click **Filters** above the results and choose **Videos** under the result type. If you're looking for a course, try **Playlist** instead. [YouTube's search filters](https://support.google.com/youtube/answer/111997?co=GENIE.Platform%3DDesktop&hl=en) let you narrow down the kind of result you want.

Now look at what's left. If you still see a heading above a group of videos, such as “Previously watched,” that's the kind of row the extension can hide. A single unrelated video between two repair guides needs a different approach.

## Hide the extra rows on desktop

1. [Install Intentional YT](/) in Chrome, Firefox or Edge. Reload any YouTube tabs you already had open.
2. Click the extension in your toolbar and select the gear for Advanced mode.
3. In **Block**, open **Home & browsing** or type `extra sections` in the settings search.
4. Enable **Hide extra sections in search**. Go back to the same results page so you can see what disappeared.

![The Advanced Block tab showing Hide extra sections in search switched on](/screenshots/guide-blockIrrelevantSearchResults.webp "Searching the extension for “extra sections” brings up the switch.")

If you want to keep the recommendation rows and hide Shorts across YouTube, turn this setting off and try **Hide Shorts** on its own.

## What changed in three searches

We checked three public YouTube searches in a signed-out Chromium window on December 21, 2026. On each page we counted the groups and individual video results already loaded, applied the extension's search rule, then turned it off again. We kept the same page open throughout each comparison.

The last two columns show the counts before and after we turned the rule on.

| Search | Extra rows | Single videos |
| --- | --- | --- |
| how to fix a bike chain | 3 to 0 | 3 to 3 |
| linear algebra eigenvalues | 2 to 0 | 18 to 18 |
| crochet for beginners | 4 to 0 | 10 to 10 |

All nine groups came back when we removed the rule. We counted the page elements that YouTube uses for groups, regardless of their heading. Some can contain Shorts. Your results can vary by account and layout.

The 31 individual results stayed visible. That includes any videos that had little to do with the search. Intentional YT leaves YouTube's ranking alone.

## When one video keeps showing up

If the same creator keeps appearing, [block that channel by its handle](/blog/block-youtube-channels-from-search-results). If several channels keep posting the same kind of video, you can [hide a phrase in the title](/blog/hide-youtube-videos-by-keyword). Both rules also apply to other supported parts of YouTube, so pick a phrase you'd be happy to lose elsewhere.

For a closer look at why two rows with similar headings can behave differently, see the [desktop YouTube layout audit](/blog/youtube-recommendation-and-shorts-surfaces-audit).
