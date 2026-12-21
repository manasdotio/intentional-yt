---
title: "How to Check Your YouTube Watch Time on PC"
slug: "check-youtube-watch-time-on-pc"
date: "2026-12-21"
author: "Manas"
topic: "Watch time"
description: "Find your personal YouTube watch time, check why the app total can be off, and measure playback on your computer without setting a daily limit."
image: "/screenshots/cover-watch-time.png"
---

# How to check your YouTube watch time on PC

To see how long you've watched YouTube on your PC today, open **Stats** in [Intentional YT](/) and look for **Today's YouTube Playback**. The counter measures playback in that browser profile from the time you install the extension.

For a look at the past week, open the YouTube app on Android with the same account you use on your computer. Tap your profile picture, then **Time management** and **Time watched**.

That report combines devices, so a lunch break on your phone and an evening on your laptop can end up in the same total. [YouTube's help page](https://support.google.com/youtube/answer/9052667?hl=en) also flags a problem with how it reports computer viewing.

## Can I check yesterday's viewing from my computer?

Open [YouTube Watch History](https://www.youtube.com/feed/history) and look for the videos you remember watching. That's useful for finding the lecture you left halfway through. Adding up the running times will give you a poor estimate if you skipped chapters, replayed a section or watched at double speed.

If you paused watch history or removed videos, the account report has gaps. Installing a timer today won't fill them in.

The watch-time chart in YouTube Studio answers a different question. It tells creators how long other people watched their uploads.

## See today's playback in your desktop browser

1. [Install Intentional YT](/) in the Chrome, Firefox or Edge profile you use for YouTube. Reload any video tabs you already had open.
2. Play a video. After a couple of minutes, pause it and click the extension in your browser toolbar.
3. Open **Stats** and look for **Today's YouTube Playback**. You can leave the daily limit off while you measure.

If the popup opens directly on **Stats** and shows zero after you've watched something, switch to **Block**, close the popup, then reopen it and select **Stats**. That brought back the correct total in our Chromium test with version 3.0.0. Avoid **Reset Today** while checking, since it clears the day's count.

## Why did nine minutes of video count as seven?

We ran a timing check with Intentional YT 3.0.0 in a fresh Chromium profile. We used a local test page that plays a video through the extension's YouTube timer. That let us control exactly when the player paused and changed speed.

| Playback | Video time | Stats total |
| --- | --- | --- |
| 5 min at normal speed | 5 min | 5 min |
| 2 min paused | 5 min | 5 min |
| 2 min at double speed | 9 min | 7 min |

![The Stats tab showing seven minutes of playback with no daily limit active](/screenshots/guide-watch-time.webp "The counter showed 7 min after the test. The last two minutes took us through four minutes of footage.")

You can try this with a lecture. Note the number in Stats before you start. Play ten minutes of the lecture at double speed without skipping ahead, then pause. Your total should go up by about five minutes.

## Why your total might look high

A concert playing in another YouTube tab still counts. If you leave it running for ten minutes while you watch a ten-minute tutorial, the two tabs can add about twenty minutes between them. The timer measures playback and can't tell which tab you were paying attention to.

Also check when your day starts. The default reset is 4 a.m. local time. If you watch something at 1 a.m., it'll count toward the day that began the previous morning. You can change the reset hour under **Focus** in the daily limit settings.

Once you have a few ordinary days to go on, use the [screen-time calculator](/tools/screen-time-calculator) to estimate what that adds up to over a year. If you want playback to pause after a set amount of time, here's [how to set a daily YouTube limit](/blog/set-youtube-daily-time-limit).
