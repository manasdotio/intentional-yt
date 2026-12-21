---
title: "How to Reduce AI Slop on YouTube"
slug: "reduce-ai-slop-on-youtube"
date: "2026-12-21"
author: "Manas"
topic: "Keyword filters"
description: "Use YouTube feedback and a short list of phrases to filter repetitive videos. See which titles a keyword filter catches and which ones slip through."
image: "/screenshots/cover-ai-videos.png"
---

# How to reduce AI slop on YouTube without hiding videos you like

If one channel keeps filling your Home page with near-identical videos, open the three-dot menu beside a recommendation and choose **Don't recommend channel** where available. If it's just one bad suggestion, choose **Not interested**. [YouTube uses that feedback](https://support.google.com/youtube/answer/6342839?hl=en) when deciding what to recommend.

It gets trickier when the same story turns up on six channels, each with a different robot voice and a slightly different title. That's where a short list of phrases can help.

## Pick the format that's annoying you

Before adding a filter, look at the last few titles you wanted to skip. What words did they have in common?

Suppose every third suggestion is someone reading a Reddit thread over game footage. Try `reddit stories` first. Blocking `reddit` would also hide a tutorial on deleting a Reddit account. Blocking `AI` could lose you a camera review that mentions AI autofocus, while the story channels carry on as usual.

A video's [AI disclosure label](https://blog.youtube/news-and-events/improving-ai-labels-viewers-creators/) can give you useful context. Intentional YT doesn't inspect that label, listen to voices or decide who made a video. Its keyword rules look at text in the title and supported description snippets.

## What three filters caught

We ran six invented titles through the extension's keyword matcher with only these phrases enabled. There were no description snippets in this test.

`reddit stories` · `ai generated` · `ai-generated`

| Example video title | Result |
| --- | --- |
| Reddit stories to fall asleep to | Hidden |
| How to spot AI-generated photos | Hidden |
| An AI generated this music | Hidden |
| The strangest thing my landlord did | Visible |
| Reddit story time | Visible |
| Portraits in watercolor | Visible |

The photography lesson is the one to watch out for. It's exactly the kind of video someone worried about AI might want to see. Both spellings of “AI generated” are useful if you rarely want that phrase in your feed. If you watch photography tutorials, try leaving both out.

## Set up a small blocklist

Open [Intentional YT](/) in your desktop browser. Under **Filters**, select **Blocklist**. Go to **Keyword Blocklist**, enter one phrase and press Enter. Repeat for any other phrases you chose.

![The Keyword Blocklist with reddit stories and the two spellings of AI generated](/screenshots/guide-ai-filter.webp "Each phrase is a separate entry. Click its × to remove it.")

Go back to a search you know well. If a useful video disappears, check its description snippet too. A phrase can match there even when it's missing from the title.

For a channel whose titles rarely repeat, put its [exact handle in Channel Blocklist](/blog/block-youtube-channels-from-search-results). You can still open a direct link someone sends you.

## Should you import the whole filter pack?

Read the [AI and reaction filter list](/tools/ai-slop-reaction-purge) before you import it. It includes broad phrases like `part 1` and `part 2`. Those two alone could hide half the lessons in a programming course.

If only a handful of entries look useful, copy those into your [keyword list](/blog/hide-youtube-videos-by-keyword) individually. That also leaves your other settings alone.
