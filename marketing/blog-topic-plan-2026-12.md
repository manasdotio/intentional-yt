# Intentional YT blog plan

Research date: December 21, 2026

The goal is to attract desktop YouTube viewers who are trying to solve a specific problem and would benefit from installing Intentional YT. The order reflects public search results, reader questions, fit with the extension, and gaps in the [22 existing posts](https://www.intentionalyt.me/blog). Search Console and paid keyword data were unavailable. These priorities are editorial judgments. No monthly volume, keyword difficulty, or ranking forecast is implied.

## Publish these four first

### 1. How to Check Your YouTube Watch Time on PC

**Primary query** — how to see time watched on YouTube PC  
**Suggested slug** — `check-youtube-watch-time-on-pc`

[YouTube Help](https://support.google.com/youtube/answer/9052667?hl=en) flags a known issue with computer watch-time reporting. [Viewers also ask where the counter went](https://www.reddit.com/r/youtube/comments/1pg45h4/does_the_youtube_time_watched_feature_still_exist/). The existing daily-limit guide explains how to stop watching. This article answers how much someone actually watched.

1. Start with the viewer's own time watched. Explain why creator analytics answers a different question.
2. Show where to find YouTube's history-based report and which activity it may miss. Check the current help page before publishing.
3. Run a small experiment with a stopwatch. Play a video for five minutes, pause for two, then play two more minutes at double speed. Record the result from **Stats** and include a real screenshot.
4. Explain what a local counter can measure from installation onward. Address previous history, other devices, other browser profiles and simultaneous playback.

Link from the [daily-limit guide](https://www.intentionalyt.me/blog/set-youtube-daily-time-limit). Offer the [screen-time calculator](https://www.intentionalyt.me/tools/screen-time-calculator) for estimates and the extension for measuring future playback.

### 2. How to Remove “People Also Watched” From YouTube Search

**Primary query** — remove people also watched YouTube search  
**Related searches** — YouTube search unrelated results, hide previously watched YouTube search  
**Suggested slug** — `remove-people-also-watched-youtube-search`

[Viewers describe several unwanted rows in one search](https://www.reddit.com/r/youtube/comments/1u5f02s/search_results_absolutely_useless_recently/). [Other results offer standalone tools](https://addons.mozilla.org/en-US/firefox/addon/youtube-suite-search-fixer/). Give readers a visual diagnosis before asking them to install anything.

1. Capture a real query with extra sections. Mark which items are regular results, Shorts, and recommendation rows.
2. Compare [YouTube's search filters](https://support.google.com/youtube/blog/400586735/changes-to-youtube-search-filters-to-improve-content-discovery?hl=en) with **Hide extra sections in search** and **Hide Shorts**. Repeat the same query and show which rows remain.
3. Explain that hiding whole rows can also hide useful sections. Individual irrelevant results can still appear. The extension does not rerank results.

Link from the [technical audit](https://www.intentionalyt.me/blog/youtube-recommendation-and-shorts-surfaces-audit) and the [channel filtering guide](https://www.intentionalyt.me/blog/block-youtube-channels-from-search-results). Offer a browser-specific install button under the comparison.

### 3. How to Hide YouTube End Screens That Cover the Last Few Seconds

**Primary query** — how to hide YouTube end screens as a viewer  
**Suggested slug** — `hide-youtube-end-screens-as-viewer`

[YouTube's creator instructions](https://support.google.com/youtube/answer/6388789?hl=en) explain how to add overlays. The reader here wants to see the end of a tutorial. Include [YouTube's own Hide button](https://support.google.com/youtube/blog/375578802/new-hide-end-screens-button-changes-to-desktop-hover-to-subscribe-button?hl=en) first.

1. Use three screenshots to distinguish creator cards during playback, the recommendation grid after playback, and autoplay.
2. Test the native control on two consecutive videos. Report whether the choice persists in that setup.
3. Show **Advanced → Block → Hide End Screens** and the separate **Disable autoplay** control. Explain that graphics baked into a video cannot be removed by hiding overlays.

Update the [existing Shorts and recommendations guide](https://www.intentionalyt.me/blog/hide-youtube-shorts-and-recommendations) when linking to this article. Its table lists two older end-screen controls. The current popup combines them.

### 4. How to Hide YouTube Comments as a Viewer

**Primary query** — hide YouTube comments as a viewer  
**Related search** — hide YouTube live chat on desktop  
**Suggested slug** — `hide-youtube-comments-as-viewer`

[YouTube's comment settings guide](https://support.google.com/youtube/answer/9483359?hl=en) focuses on creators. [Viewer-focused tools](https://addons.mozilla.org/en-US/firefox/addon/youtube-comments-live-chat/) show a separate use case.

1. Show a video with comments hidden and the description and chapters still accessible.
2. Compare **Hide comments** with **Hide live chat** on a regular upload, stream and replay. Report any layouts that differ.
3. Show how to turn comments back on for tutorial troubleshooting. Include the distinction between personal display settings and channel moderation.

Link from the [study guide](https://www.intentionalyt.me/blog/use-youtube-for-studying-without-distractions). Point to the [interactive demo](https://www.intentionalyt.me/#demo) and invite readers to toggle comments themselves.

## Next six topics

| Order | Proposed title and search phrase | What would make the article useful | Existing page to connect |
| --- | --- | --- | --- |
| 5 | **How to Reduce AI Slop on YouTube** · block AI videos on YouTube | [Readers want a reliable filter](https://www.reddit.com/r/youtube/comments/1vd4rqk/is_there_really_no_option_to_block_any_ai_videos/). Test title rules on a small labeled sample. Show missed videos and false positives. Keywords cannot detect AI authorship. | [AI and reaction filter](https://www.intentionalyt.me/tools/ai-slop-reaction-purge) |
| 6 | **Why YouTube Keeps Playing Another Video With Autoplay Off** · YouTube autoplay off still playing | Compare a single video, playlist, and Mix. Start with [native autoplay](https://support.google.com/youtube/answer/6327615?co=GENIE.Platform%3DDesktop&hl=en) and reproduce a [playlist complaint](https://www.reddit.com/r/youtube/comments/1tqnv17/youtube_now_autoplays_a_video_when_a_playlist/). Explain what each switch actually stops. | [Recommendations guide](https://www.intentionalyt.me/blog/hide-youtube-shorts-and-recommendations) |
| 7 | **How to Stop YouTube Videos Playing When You Hover** · turn off YouTube hover previews | Compare [inline playback](https://support.google.com/youtube/answer/7640367?hl=en) and [thumbnail previews](https://support.google.com/youtube/answer/7074781?hl=en). Show the native setting and test **Disable hover previews** on Home and Search. | [Thumbnail guide](https://www.intentionalyt.me/blog/replace-clickbait-youtube-thumbnails-neutral-frames) |
| 8 | **How to Avoid YouTube Spoilers Before You Watch a Match or Finish a Game** · block YouTube spoilers | [Dedicated spoiler tools](https://addons.mozilla.org/en-US/firefox/addon/no-youtube-spoilers/) exist. Give two temporary keyword lists, show how to hide thumbnails and comments, and explain how to undo the setup afterward. | [Keyword guide](https://www.intentionalyt.me/blog/hide-youtube-videos-by-keyword) |
| 9 | **How to Hide YouTube Mixes and Keep Your Own Playlists** · remove YouTube Mix playlists | [Viewers describe unwanted Mixes](https://www.reddit.com/r/youtube/comments/1l8p6b9/). Compare a Mix tile, a saved playlist and a Mix already playing. Show **Hide mix playlists** without claiming it stops YouTube creating queues. | [Search-only setup](https://www.intentionalyt.me/tools/deep-work-youtube-mode) |
| 10 | **How to Remove Shorts From YouTube Subscriptions and Keep Regular Uploads** · hide Shorts in subscriptions | [A competing guide covers the basic steps](https://youtubefocus.com/blog/how-to-remove-shorts-from-the-youtube-subscriptions-feed/). Publish separately only with an original comparison of the same channel's Shorts and long uploads. Explain that the extension's Shorts switch affects multiple pages. | [Shorts guide](https://www.intentionalyt.me/blog/hide-youtube-shorts-and-recommendations) |

## Timely checks before publishing

- **Refresh the existing Shorts guide now.** Add a section on why Shorts may still appear after someone sets a zero-minute limit. [YouTube documents the app setting](https://support.google.com/youtube/answer/16671528?hl=en) and [reporting describes differences across feeds](https://9to5google.com/2026/04/15/youtube-shorts-turn-off-zero-minute-timer-setting/). Test Home, Subscriptions, search and direct links separately on desktop. Keep the current URL.
- **Investigate “Why YouTube Shorts Keep Opening in the Shorts Player.”** [December reports](https://www.reddit.com/r/youtube/comments/1ygdxyv/shorts_no_longer_viewable_through_regular_ui/) describe redirects back from the normal player. The extension also uses a watch URL. Test the same Short signed in and signed out, with and without the extension. If reproducible, move a dated troubleshooting note ahead of the backlog. Only recommend a fix that succeeds in testing.
- **Watch the new desktop sidebar.** [Viewers report a layout with comments, description and playlists in a side panel](https://www.reddit.com/r/youtube/comments/1yotu2b/wtf_is_this_new_update_i_just_refreshedand_i_see/). If the layout is available, document what changes when hiding suggestions. Avoid promising restoration of the old layout.

## Decide what to publish next

Record each publication date. In Search Console, compare the latest 28 complete days with the previous 28 for each page and query, separating desktop and mobile. Prioritize relevant queries with recurring impressions and average positions around 8–20. If an existing page already attracts the query, strengthen it first. Review store acquisition separately using the [measurement checklist](blog-acquisition-check.md). Search clicks alone cannot establish installs.
