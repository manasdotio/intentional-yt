---
title: "How to Whitelist YouTube Channels (And Block Everything Else)"
slug: "whitelist-youtube-channels-allowlist-guide"
date: "2026-11-05"
modified: "2026-12-05"
author: "Manas"
description: "How to allow only specific YouTube channels on desktop and block the rest. A practical guide to channel allowlists, dim mode, and PIN-locking your setup."
image: "/screenshots/cover-allowlist-mode.png"
---

# How to whitelist YouTube channels and block everything else

Blocking channels one by one works when you only want to hide a couple of creators. It breaks down when you need YouTube quiet for studying or want to set up a browser for someone else, because blocking three sensational channels just clears room for five similar ones.

A whitelist flips the rule. Instead of maintaining an endless ban list, you hide or dim recommendations by default and approve only the channels you trust.

I added a local **Allowlist Mode** to Intentional YT starting in version 2.6.0. Here is how to set it up in desktop Chrome, Edge, Brave, and Firefox, plus how to keep yourself or others from switching it right back off.

## Why YouTube has no official whitelist on the web

YouTube's business depends on watch time and ad impressions, so it does not give web users an easy toggle to lock recommendations to a small creator list. Google's only built-in whitelist is the "Approved content only" option inside the mobile **YouTube Kids** app, which does not exist on desktop browsers and wraps everything in a toddler-focused interface.

Network routers and DNS filters like Pi-hole or NextDNS cannot solve this either. Because web traffic uses HTTPS encryption, a router sees `youtube.com` but cannot read page paths, video titles, or channel handles. A router can allow YouTube or block the whole domain, nothing in between. Filtering individual creators on desktop has to happen inside the browser DOM after the page loads.

## How Allowlist Mode works in Intentional YT

Intentional YT supports two filtering modes. In **Blocklist Mode** (the default), YouTube runs normally except for channels and keywords on your blocklist. In **Allowlist Mode**, recommendations, search results, and sidebar suggestions are hidden or dimmed unless the creator or keyword matches your approved list.

The extension checks each video container against your saved `@handles` and channel IDs and removes or dims unapproved cards. Everything stays on your computer inside `browser.storage.local` with no external servers involved.

## Setting up an allowlist step by step

Install Intentional YT on your browser if you have not yet:
* [Chrome Web Store](https://chromewebstore.google.com/detail/intentional-yt/plhapakjiekkfhpjmhmjaplnbckpndbg)
* [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/intentional-yt-youtube-/jjgijacfockomgkhljkhalhapnloonbb)
* [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/intentional-yt/)

Click the Intentional YT icon in your browser toolbar, open the **Filters** tab (or **Blocklists** depending on your layout), and switch the filter mode from **Blocklist** to **Allowlist**.

In **Allowed Channels**, enter handles, channel URLs, or names such as `@3blue1brown`, `@mitocw`, and `@khanacademy`, pressing **Enter** or **Add** after each one. Use `@handle` whenever possible because handles are unique, while multiple creators can share the same display name.

Next, pick how unapproved videos should behave. **Hide** removes non-approved videos from the layout completely so your home feed and search lists only show approved creators. **Dim** leaves non-approved cards on the page at 18% opacity with color stripped out. Dim mode works well when you need to research a new topic without bright clickbait thumbnails pulling your attention away from approved channels.

## Adding channels directly from video cards

You do not need to open the popup every time you discover a good channel. Turn on **Show Quick Action buttons** under the filter settings. When Allowlist Mode is active, a `+ Allow` button appears next to the channel name on each video card. Clicking it adds that creator to your local list right away, with a five-second **Undo** prompt if you slip.

## Adding topic keywords to your allowlist

You can approve whole subjects alongside specific creators. If you are studying organic chemistry, add `organic chemistry`, `reaction mechanism`, or `stereochemistry` to your **Keyword Allowlist**. Videos matching those terms stay visible in search results even from channels not yet on your list.

## Optional: lock your allowlist with a PIN

If fatigue pushes you to turn filters off, or if you are configuring a study laptop for a student, enable **Focus Lock** in the **Focus** tab. Pick a 4-digit PIN and a cooldown timer (`5`, `10`, `30`, or `60` minutes). Once locked, switching back to Blocklist Mode, removing approved channels, or raising daily watch limits requires entering the PIN and waiting out the cooldown, even across browser restarts. See [how to password-lock your YouTube blocker with Focus Lock](/blog/password-lock-youtube-blocker-focus-lock) for details.

## Comparing whitelist methods

| Feature | YouTube Kids | Router / DNS Blocker | Intentional YT Allowlist |
| --- | --- | --- | --- |
| Works on desktop web browsers | No | Yes | Yes |
| Restricts regular YouTube | No (separate app) | No (blocks the whole domain) | Yes |
| Needs a Google login | Yes | No | No |
| PIN lock support | In-app passcode | Router admin login | Focus Lock |
| Can dim instead of hide | No | No | Yes |

## Common questions

### Does this require a YouTube account?
No. Intentional YT filters elements directly in the browser DOM, so it works signed in, signed out on a shared guest profile, or in private windows.

### What happens when I search for something?
In **Hide** mode, search results from channels outside your allowlist are removed. In **Dim** mode, unapproved results fade out while your approved creators stay bright and readable.

### Can I temporarily view an unlisted video?
If Focus Lock is off, click **Snooze** in the extension popup to pause filtering for 15, 30, or 60 minutes. Allowlist Mode turns back on automatically when the timer expires.

### Related guides

* [Browse the 90+ channel Study Allowlist](/tools/study-allowlist) and [Focus Toolkit](/tools)
* [How to block YouTube channels from search results](/blog/block-youtube-channels-from-search-results)
* [How to block YouTube channels without signing in](/blog/block-youtube-channels-without-signing-in)
* [How to use YouTube for studying without distractions](/blog/use-youtube-for-studying-without-distractions)
* [Compare Intentional YT, Unhook, and UnTrap](/blog/intentional-yt-vs-unhook-vs-untrap)
* [How to set a daily YouTube time limit](/blog/set-youtube-daily-time-limit)
